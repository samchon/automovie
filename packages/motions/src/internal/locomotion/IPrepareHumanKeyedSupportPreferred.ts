import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

export interface IPrepareHumanKeyedSupportPreferred {
  name: string;
  time: number;
  posture: IAutoMovieMotionHumanBase.ISupportKey["posture"];
  stop?: boolean;
}
