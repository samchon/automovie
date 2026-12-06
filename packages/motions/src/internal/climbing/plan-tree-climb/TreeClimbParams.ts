import type { IAutoMovieMotionHumanTreeClimb } from "@automovie/interface";

import type { ITreeClimbFromSupport } from "./ITreeClimbFromSupport";

export type TreeClimbParams =
  | IAutoMovieMotionHumanTreeClimb.IParams
  | ITreeClimbFromSupport;
