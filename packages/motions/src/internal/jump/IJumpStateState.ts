import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJumpStateLeg } from "./IJumpStateLeg";

/**
 * One finalized source state.
 */
export interface IJumpStateState {
  /**
   * Actual finalized canonical pose.
   */
  pose: IAutoMoviePose;
  /**
   * World root translation, metres.
   */
  root: IAutoMovieVector3;
  /**
   * Achieved clinical angles, degrees; neutral nulls read as zero.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];
  /**
   * Achieved geometry of both legs in the canonical root frame.
   */
  legs: Record<AutoMovieHumanSide, IJumpStateLeg>;
}
