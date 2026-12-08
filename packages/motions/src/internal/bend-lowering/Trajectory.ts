import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export type Trajectory = (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  standing: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture;
