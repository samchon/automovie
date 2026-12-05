import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * One changing share/turn of a fixed entered or solved-launch articulation.
 */
export type ShapeReader = (
  ratio: number,
  turn: number,
) => IAutoMovieMotionHumanPosture;
