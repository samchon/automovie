/*
 * The crawl law's limb clearances, owned below the crawl so the support
 * planner can lift its stepping limbs by the same rise without importing the
 * crawl, which itself plans through the support planner (#4191).
 */
export namespace CrawlData {
  /*
   * A swinging hand's rise, metres (provisional).
   */
  export const LIFT: number = 0.04;
}
