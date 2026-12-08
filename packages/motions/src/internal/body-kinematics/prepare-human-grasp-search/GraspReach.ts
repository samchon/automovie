import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import type { GraspUseReader } from "./GraspUseReader";

export type GraspReach = IAutoMovieMotionHumanGrasp.IReach & {
  use?: GraspUseReader;
};
