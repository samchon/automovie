import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * The other performers of a mutual act.
 */
export type Partner = NonNullable<
  Parameters<IAutoMovieMotionHumanActionContext["meeting"]>[2]
>;
