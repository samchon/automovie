import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFlightLeg } from "./IAutoMovieMotionFlightLeg";

/**
 * A winged flight through ordered manoeuvres, banked into its turns.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionCourseFlight {
  /** The winged flight. */
  readonly type: "flight";

  /** Where it starts. */
  readonly start: IAutoMovieMotionCourseFlight.IStart;

  /**
   * The manoeuvres in order.
   *
   * @minItems 1
   */
  readonly legs: readonly IAutoMovieMotionFlightLeg[];

  /** Greatest acceleration along the path, metres per second squared. */
  readonly acceleration: number;

  /**
   * Greatest braking, metres per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly deceleration: number;

  /** Greatest bank, degrees; unlimited when absent. */
  readonly bank?: number;

  /** Greatest roll speed, degrees per second; unlimited when absent. */
  readonly roll?: number;

  /** Greatest load, in weights; unlimited when absent. */
  readonly load?: number;

  /** The nose's angle above the path, degrees; 0 when absent. */
  readonly incidence?: number;
}

/** The entry of {@link IAutoMovieMotionCourseFlight}. */
export namespace IAutoMovieMotionCourseFlight {
  /** The reference point and the rate it enters with. */
  export interface IStart {
    /** The flyer's reference point, world metres. */
    readonly position: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. */
    readonly heading: number;

    /** The path's angle above level, degrees. */
    readonly climb: number;

    /**
     * Metres per second.
     *
     * @minimum 0
     */
    readonly speed: number;

    /** The film second it begins. */
    readonly time: number;
  }
}
