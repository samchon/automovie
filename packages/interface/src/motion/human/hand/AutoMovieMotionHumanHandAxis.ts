/**
 * A direction of the performer's floor frame: `out` is away from the midline
 * on the acting hand's side and `in` toward it, so one name serves both
 * hands.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type AutoMovieMotionHumanHandAxis =
  | "out"
  | "in"
  | "up"
  | "down"
  | "forward"
  | "back";
