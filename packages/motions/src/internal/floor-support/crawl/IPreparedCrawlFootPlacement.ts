import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IPlantedResult } from "./resolve-planted-crawl-foot/IPlantedResult";

/*
 * The `placing` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `placing`.
 */
export interface IPreparedCrawlFootPlacement {
  /**
   * The `body` `crawl.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The `tucks` `crawl.plan` prepared.
   */
  tucks: IPlantedResult["tucks"];
}
