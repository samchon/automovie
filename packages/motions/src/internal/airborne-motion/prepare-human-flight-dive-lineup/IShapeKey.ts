import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** One direct airborne shape at a flight second. */
export interface IShapeKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}
