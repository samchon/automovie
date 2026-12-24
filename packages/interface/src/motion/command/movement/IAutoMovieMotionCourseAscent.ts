import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A staged launch and gravity turn from a level pad, +Y along thrust.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionCourseAscent {
  /** The powered ascent. */
  readonly type: "ascent";

  /** The pad, world metres. */
  readonly pad: IAutoMovieVector3;

  /** The ignition's film second. */
  readonly start: number;

  /**
   * The stages, first to last.
   *
   * @minItems 1
   */
  readonly stages: readonly IAutoMovieMotionCourseAscent.IStage[];

  /**
   * The payload, kilograms.
   *
   * @minimum 0
   */
  readonly payload: number;

  /** Seconds from a burnout to the separation and next ignition; 0 when absent. */
  readonly coast?: number;

  /** Degrees about +Y from +Z toward +X the craft pitches over toward. */
  readonly heading: number;

  /** Seconds after ignition the pitch-over begins. */
  readonly pitchTime: number;

  /**
   * The pitch-over's kick from vertical, degrees.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 90
   */
  readonly pitch: number;
}

/** Stages of {@link IAutoMovieMotionCourseAscent}. */
export namespace IAutoMovieMotionCourseAscent {
  /** One powered stage. */
  export interface IStage {
    /**
     * Dry mass, kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly dry: number;

    /**
     * Propellant, kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly propellant: number;

    /**
     * Thrust, newtons.
     *
     * @exclusiveMinimum 0
     */
    readonly thrust: number;

    /**
     * Specific impulse, seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly impulse: number;
  }
}
