import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * Place one authored posture at a local second.
 */
export type Pose = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture;
