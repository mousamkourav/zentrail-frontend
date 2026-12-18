import Banner from "@/comman-component/banner";
import FAQ from "@/comman-component/commonFaq";
import SEO from "@/comman-component/Seo";
import BlogDescription from "@/component/blog/BlogDescription";
import SingleBlogSuggested from "@/component/blog/SingleBlogSuggested";
import { BASE_URL_API } from "@/lib/common";
import axios from "axios";
import React from "react";

const SingleBlock = ({ blog, suggestedBlogs }) => {
  const faqData = blog?.faq || [];

  function formatDate(dateString) {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString("default", { month: "long" });
    const year = date.getFullYear();
    const getSuffix = (d) => {
      if (d >= 11 && d <= 13) return "th";
      switch (d % 10) {
        case 1:
          return "st";
        case 2:
          return "nd";
        case 3:
          return "rd";
        default:
          return "th";
      }
    };
    return `${month} ${day}${getSuffix(day)}, ${year}`;
  }

  return (
    <>
      <SEO
        metaTitle={blog?.meta?.title}
        metaDescription={blog?.meta?.description}
        keywords={blog?.meta?.keywords}
        ogTitle={blog?.ogTags?.title}
        ogDescription={blog?.ogTags?.description}
        twitterTitle={blog?.meta?.title}
        twitterDescription={blog?.meta?.description}
        robots="index, follow"
      />
      <div className="relative">
        <Banner
          bgImage={blog?.featuredImage?.url}
          title={blog?.title}
          breadcom={[
            { id: 1, title: "blogs", url: "/blogs" },
            {
              id: 2,
              title: ` ${blog?.uid}` || "Blog Detail",
              // url: `/blogs/${blog?.slug}`,
            },
          ]}
          date={formatDate(blog?.createdAt)}
        />
        <div className="bg-[#00000018]  inset-0" />
      </div>
      <BlogDescription blog={blog} />
      <FAQ faqData={faqData} />
      <SingleBlogSuggested suggestedBlogs={suggestedBlogs} />
    </>
  );
};
export default SingleBlock;

export async function getStaticPaths() {
  // Don't pre-render blogs at build time. If the API is slow or asleep during
  // a deploy, every blog would be baked in as a 404 until the next deploy.
  // Pages are rendered on first visit instead and then cached (ISR).
  return {
    paths: [],
    fallback: "blocking",
  };
}

export async function getStaticProps({ params }) {
  const slug = params.id;

  let blog = null;
  try {
    const blogRes = await axios.get(`${BASE_URL_API}blogs/${slug}/travel`, {
      timeout: 20000,
    });
    blog = blogRes?.data?.blog || null;
  } catch (error) {
    // Only a real "not found" from the API should become a 404 page.
    if (error?.response?.status === 404) {
      return { notFound: true, revalidate: 300 };
    }
    // Any other failure (timeout, 5xx, network) must not be cached as a 404.
    // Throwing keeps serving the last good version of the page and retries
    // on the next request.
    console.error("Blog API error for", slug, error.message);
    throw new Error(`Failed to load blog "${slug}": ${error.message}`);
  }

  if (!blog) {
    return { notFound: true, revalidate: 300 };
  }

  let suggestedBlogs = [];
  try {
    const suggestedRes = await axios.get(
      `${BASE_URL_API}blogs/all/travel?type=blog&status=Published&page=1&limit=4`,
      { timeout: 20000 },
    );
    suggestedBlogs = suggestedRes?.data?.blogs || [];
  } catch (error) {
    // Suggested blogs are optional; never 404 the page because of them.
    console.error("Suggested blogs API error:", error.message);
  }

  return {
    props: {
      blog,
      suggestedBlogs,
    },
    revalidate: 1800,
  };
}
