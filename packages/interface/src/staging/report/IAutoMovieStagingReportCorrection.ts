import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";
import type { IAutoMovieStagingOpponent } from "./IAutoMovieStagingOpponent";

/**
 * How far the played motion left the base, or the way that was laid for a wish, over
 * one interval.
 *
 * An interval that no correction names was played as it was laid.
 */
export interface IAutoMovieStagingReportCorrection {
  /** Id of the body. */
  readonly body: string;

  /** The coordinate, or `null` for the root link. */
  readonly coordinate: IAutoMovieRigCoordinate | null;

  /** Seconds in which it differs from that base or way, with growth and fading. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * The greatest difference. For the root it is the length, and `turn` is its
   * greatest turn.
   */
  readonly most: IAutoMovieQuantity;

  /** Greatest turn of the root, degrees, or `null` for a coordinate. */
  readonly turn: number | null;

  /** The second of the greatest difference. */
  readonly worst: number;

  /** The statements and limits for which it was made. */
  readonly for: readonly IAutoMovieStagingOpponent[];
}
