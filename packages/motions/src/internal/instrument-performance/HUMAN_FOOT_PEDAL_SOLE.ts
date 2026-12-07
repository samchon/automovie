import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/** The sole sockets that must clear the ground during a pedal transfer, heel then ball. */
export const HUMAN_FOOT_PEDAL_SOLE: readonly IAutoMovieMotionHumanFoot.Socket[] = [
  "heel",
  "ball",
  "toe",
];
