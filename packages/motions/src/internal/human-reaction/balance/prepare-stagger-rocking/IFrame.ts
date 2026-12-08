import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { StaggerFeet } from "../StaggerFeet";

/**
 * The settled recovery and the exact root and phase its legs use for this
 * query.
 */
export interface IFrame {
  posture: IAutoMovieMotionHumanPosture;
  solved: ReturnType<StaggerFeet["solve"]>;
  root: IAutoMovieVector3;
  t: number;
  reacting: number;
}
