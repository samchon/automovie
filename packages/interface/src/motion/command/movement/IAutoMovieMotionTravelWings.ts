/**
 * A mirrored wing stroke, or wings held spread, for the course's span.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelWings {
  /** The wing stroke. */
  readonly type: "wings";

  /** `glide` and `soar` hold the wings spread. `hover` strokes horizontally. */
  readonly mode: "flap" | "glide" | "hover" | "flapBound" | "flapGlide" | "soar";

  /**
   * The links whose positive travel raises each wing from its spread pose, or
   * sweeps it rearward in `hover`. Absent to read the stroke without a rig.
   */
  readonly shoulders?: {
    /** The left wing. */
    readonly left: string;

    /** The right wing. */
    readonly right: string;
  };

  /** The hinges that tuck the outboard wings. Required for `flapBound`. */
  readonly folds?: {
    /** The left wing. */
    readonly left: IAutoMovieMotionTravelWings.IFold;

    /** The right wing. */
    readonly right: IAutoMovieMotionTravelWings.IFold;
  };

  /**
   * The body's mass, kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /**
   * Tip to tip, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly span: number;

  /**
   * Both wings' area, square metres.
   *
   * @exclusiveMinimum 0
   */
  readonly area: number;

  /**
   * Active beats per second. Pennycuick's cruising-bird estimate when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly frequency?: number;

  /**
   * Peak-to-peak stroke angle, degrees.
   *
   * @exclusiveMinimum 0
   * @maximum 180
   */
  readonly amplitude: number;

  /**
   * The share of each `flapBound` or `flapGlide` period spent flapping; unused
   * by the other modes.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly duty?: number;

  /**
   * Metres per second squared; 9.80665 when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly gravity?: number;

  /**
   * Fluid density, kilograms per cubic metre; 1.225 when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly density?: number;
}

/** Fold hinges of {@link IAutoMovieMotionTravelWings}. */
export namespace IAutoMovieMotionTravelWings {
  /** One hinge that folds a wing from its spread rest pose. */
  export interface IFold {
    /** A hinge under the corresponding shoulder. */
    readonly link: string;

    /** Signed travel from spread to tucked, nonzero, within 180 degrees. */
    readonly folded: number;
  }
}
