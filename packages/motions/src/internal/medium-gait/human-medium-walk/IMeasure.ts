import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The two anatomical depths that limit the admitted media.
 */
export type IMeasure = Pick<
  IAutoMovieMotionHumanBody["measure"],
  "chestHeight" | "shank"
>;
