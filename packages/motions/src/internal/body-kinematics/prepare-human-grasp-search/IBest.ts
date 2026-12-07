import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import type { GraspUseReader } from "./GraspUseReader";

/**
 * The best candidate so far: its reach, its cost, whether it holds the required
 * measure and that measure.
 */
export interface IBest {
  reach: IAutoMovieMotionHumanGrasp.IReach | undefined;
  least: number;
  held: boolean;
  nearest: number;
  use: GraspUseReader | undefined;
}
