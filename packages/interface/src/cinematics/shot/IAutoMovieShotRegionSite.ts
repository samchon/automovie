import type { IAutoMovieShotTargetSite } from "./IAutoMovieShotTargetSite";

/** Frame a material site before display corrections on the region's performer. */
export interface IAutoMovieShotRegionSite extends Omit<
  IAutoMovieShotTargetSite,
  "performer"
> {
  /** The region selects the performer for all its frames. */
  readonly performer?: never;
}
