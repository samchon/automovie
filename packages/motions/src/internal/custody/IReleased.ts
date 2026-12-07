import type {
  IAutoMovieMotionHumanHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCustodyReboundBall } from "../prop-custody/IHumanCustodyReboundBall";

/**
 * What a launch's velocity is read from at its release.
 */
export interface IReleased {
  /** The release second. */
  time: number;
  /** A rebound's return second. */
  back: number | undefined;
  /** The release point, world. */
  point: IAutoMovieVector3;
  /** The arrival scatter of a target or angle aim. */
  shift: IAutoMovieVector3;
  /** The original registration of the hand that takes the rebound. */
  returning: IAutoMovieMotionHumanHeld.IHeld | undefined;
  /** A ball's bounce, for a rebound; a point's when absent. */
  ball: IHumanCustodyReboundBall | undefined;
}
