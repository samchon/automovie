import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * The sole sockets of Socket, as data.
 */
export const HUMAN_FOOT_SOCKETS: readonly ["heel", "ball", "toe"] = [
  "heel",
  "ball",
  "toe",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanFoot.Socket>[];
