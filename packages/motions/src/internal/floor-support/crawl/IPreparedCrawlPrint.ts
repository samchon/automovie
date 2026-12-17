import type { IPlantedResult } from "./resolve-planted-crawl-foot/IPlantedResult";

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
  frame: IPlantedResult["frame"];

  /**
   * The `stride` `crawl.plan` prepared.
   */
  stride: number;

  /**
   * The `landed` `crawl.plan` prepared.
   */
  landed: number;

}
