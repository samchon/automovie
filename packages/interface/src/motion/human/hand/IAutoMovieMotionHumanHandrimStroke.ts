/**
 * One single-handed or bilateral push and recovery performed by a rider already
 * seated on a moving manual wheelchair with one seat. The prop supplies the rim
 * material-point reader and owns its trajectory throughout the stroke.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandrimStroke {
  /** Subject id of the manual wheelchair. */
  on: string;

  /**
   * Wheel affordance ids on their respective sides of the seat, each with a
   * moving rim point.
   */
  rims: IAutoMovieMotionHumanHandrimStroke.IRims;

  /** Active hand when the other remains at rest. Both push when omitted. */
  hand?: "left" | "right";

  /**
   * Seconds from the seated entry to the catch. Positive and finite.
   *
   * @exclusiveMinimum 0
   */
  approach: number;

  /**
   * Seconds from catch to release. Positive and finite.
   *
   * @exclusiveMinimum 0
   */
  push: number;

  /**
   * Seconds from release to the seated arm pose. Positive and finite.
   *
   * @exclusiveMinimum 0
   */
  recovery: number;
}

/** Named shapes of `IAutoMovieMotionHumanHandrimStroke`. */
export namespace IAutoMovieMotionHumanHandrimStroke {
  /** The `rims` of `IAutoMovieMotionHumanHandrimStroke`. */
  export interface IRims {
    /** Wheel affordance id on the seat's left side. */
    left: string;

    /** Wheel affordance id on the seat's right side. */
    right: string;
  }
}
