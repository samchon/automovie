import type { IAutoMovieShotTargetDisplaySite } from "./IAutoMovieShotTargetDisplaySite";

/** Frame a site after skinning and contact corrections on the region's performer. */
export interface IAutoMovieShotRegionDisplaySite extends Omit<
  IAutoMovieShotTargetDisplaySite,
  "performer"
> {
  /** The region selects the performer for all its frames. */
  readonly performer?: never;
}
