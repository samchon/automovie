import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export interface IThighSample {
  posture: IAutoMovieMotionHumanPosture;
  goals: IAutoMovieMotionHumanPosture["limbs"];
}
