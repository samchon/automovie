import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

/**
 * A prop's mobility and named contact surfaces.
 */
export type IProp = Pick<
  IAutoMovieMotionHumanProp,
  "affordances" | "fixed" | "motion" | "hasArticulations"
>;
