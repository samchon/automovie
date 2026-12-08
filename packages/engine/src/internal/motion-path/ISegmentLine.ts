import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlacedLeaf } from "./IPlacedLeaf";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./bake-motion-path/IPreparedCubic";

/**
 * One segment's cubic and the readers used for its nearest-point query.
 */
export interface ISegmentLine {
  cubic: IBakeMotionPathPreparedCubic;
  hull: (point: IAutoMovieVector3) => number;
  quintic: (point: IAutoMovieVector3) => number[];
  leafAt: (u: number) => IPlacedLeaf;
}
