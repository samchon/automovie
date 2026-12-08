import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStaggerLeanTrunk } from "./IStaggerLeanTrunk";

/**
 * The lean's reading at a second: the trunk's tilt, the upright root and
 * the reaction's eased share.
 */
export type IStaggerLeanReading = {
  trunk: IStaggerLeanTrunk;
  root: IAutoMovieVector3;
  ease: number;
};
