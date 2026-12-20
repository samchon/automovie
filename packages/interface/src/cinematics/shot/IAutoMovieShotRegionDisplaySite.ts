import type { IAutoMovieShotTargetDisplaySite } from "./IAutoMovieShotTargetDisplaySite";

/** Frame a site after skinning and contact corrections on the region's performer. */
export interface IAutoMovieShotRegionDisplaySite
  extends Omit<IAutoMovieShotTargetDisplaySite, "performer"> {}
