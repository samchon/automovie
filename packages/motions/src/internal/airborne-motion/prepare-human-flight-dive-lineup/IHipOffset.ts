import type { IAutoMovieMotionHumanPosture, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

export interface IHipOffset {
  pose(posture: IAutoMovieMotionHumanPosture, rotation: IAutoMovieQuaternion): IAutoMovieVector3;
  point(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;
}
