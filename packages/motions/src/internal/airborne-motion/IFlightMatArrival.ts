import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

export interface IFlightMatArrival {
  start: number;
  through: number;
  end: number;
  clockEnd: number;
  mat: IAutoMovieMotionFrameTargetSite;
  frequency: number;
  travel: number;
  land: "back" | "feet" | "chest";
}
