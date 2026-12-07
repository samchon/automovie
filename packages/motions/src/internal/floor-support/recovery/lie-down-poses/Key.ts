import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * The intermediate and terminal keys in a floor route.
 */
export type Key =
  | "sit"
  | "kneel"
  | "quadruped"
  | IAutoMovieMotionHumanLieDown.Position;
