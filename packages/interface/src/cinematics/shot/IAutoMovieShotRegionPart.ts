import type { IAutoMovieShotTargetPart } from "./IAutoMovieShotTargetPart";

/** Frame a rigid part origin or named feature on the region's performer. */
export interface IAutoMovieShotRegionPart
  extends Omit<IAutoMovieShotTargetPart, "performer"> {}
