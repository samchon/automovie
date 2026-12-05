import { resolvePlantedCrawlFoot } from "./resolvePlantedCrawlFoot";

/*
 * The `print` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `print`.
 */
export interface IPreparedCrawlPrint {
  /**
   * The `frame` `crawl.plan` prepared.
   */
  frame: ReturnType<typeof resolvePlantedCrawlFoot>["frame"];

  /**
   * The `stride` `crawl.plan` prepared.
   */
  stride: number;

  /**
   * The `landed` `crawl.plan` prepared.
   */
  landed: number;

}
