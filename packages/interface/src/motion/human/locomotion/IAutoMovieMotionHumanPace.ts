/**
 * How fast a body goes on foot, for any body: a Froude number, `v² / (g l)` with
 * `l` the hip height, or a speed measured on a person of a stated hip height,
 * which the engine carries to this body by the same number.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export type IAutoMovieMotionHumanPace = (
  | {
      /**
       * Squared speed over gravity times the hip height.
       *
       * @exclusiveMinimum 0
       */
      readonly froude: number;
    }
  | {
      /**
       * Measured speed, metres per second.
       *
       * @exclusiveMinimum 0
       */
      readonly speed: number;

      /**
       * Hip height of the people measured, metres.
       *
       * @exclusiveMinimum 0
       */
      readonly hipHeight: number;
    }
) & {
  /**
   * Fraction of a stride a foot stands, below half for a run's flight. A walk
   * when absent.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly duty?: number;
};
