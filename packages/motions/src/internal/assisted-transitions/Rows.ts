import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

/**
 * The carries' rows.
 */
export type Rows = Readonly<
  Record<IAutoMovieMotionHumanCarried.Carry, IAutoMovieMotionHumanCarried.IRow>
>;
