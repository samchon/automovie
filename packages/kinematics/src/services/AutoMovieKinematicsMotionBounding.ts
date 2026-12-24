import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBound,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { boundMotion } from "../internal/staged-motion/boundMotion";

/** Tell what bodies cannot leave between two seconds. */
export namespace AutoMovieKinematicsMotionBounding {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /** Seconds that the bounds cover. */
    readonly interval: IAutoMovieMotionInterval;

    /** Numbers of the bodies, or `null` for all. */
    readonly bodies: Int32Array | null;

    /** Whether each link gets a bound of its own beside that of its body. */
    readonly links: boolean;
  }

  /**
   * Bound the places and speeds of bodies over an interval.
   *
   * No solid of a body and no point of its loose parts is outside its volume at
   * any second of the interval, and none is faster than its speed. The bounds
   * follow from the coefficients of the curves and not from samples. They may be
   * larger than what is reached, and a shorter interval gives tighter ones. A
   * body that does not exist in the interval has no entry. The interval may cross
   * impacts and changes of a holder: the bound then covers both sides of each,
   * and speed and acceleration are those between them. What the jumps themselves change is
   * `leap`.
   *
   * A proof of clearance, a camera that frames a body and a shadow all rest on
   * it. An interval that leaves the motion is bounded where the motion is, with an error of
   * the kind `range`. A body whose attitude has no bound has no entry, with an error of the
   * kind `undecided`, because a guess would let it pass a test. The cost grows with the links
   * and with the pieces of the curves in the interval.
   */
  export function bound(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IAutoMovieStagedBound[], readonly IAutoMovieStagedBound[]> {
    return boundMotion(props);
  }
}
