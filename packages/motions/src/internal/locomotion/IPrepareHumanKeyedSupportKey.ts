import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export interface IPrepareHumanKeyedSupportKey {
  time: number;
  type: "stop" | "pass";
  posture: IAutoMovieMotionHumanPosture;
}
