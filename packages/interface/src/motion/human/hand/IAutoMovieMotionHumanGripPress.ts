/**
 * A mechanism pushed in against the target's +Y, its outward normal (a
 * button, a pedal).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGripPress {
  /** The variant's tag. */
  type: "press";

  /**
   * How far it is pushed in, metres, positive; the target articulation's own
   * `travel` when absent.
   *
   * @exclusiveMinimum 0
   */
  travel?: number;
}
