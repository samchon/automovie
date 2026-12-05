import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

export interface ILineupFlight {
  release: number;
  takeoff: IAutoMovieMotionHumanPosture;
  shape: IAutoMovieMotionHumanPosture;
  hipsAt(t: number): IAutoMovieVector3;
  entryTime: number;
  finalOffset: IAutoMovieVector3;
}
