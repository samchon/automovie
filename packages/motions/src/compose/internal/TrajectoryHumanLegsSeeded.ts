import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * A posture at a second with its leg goals carrying the trajectory's seeds there;
 * a posture with no leg goal unchanged.
 */
export type TrajectoryHumanLegsSeeded = (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => IAutoMovieMotionHumanPosture;
