/**
 * A prop released at the contact (a throw, a pass): the speed at contact is
 * the magnitude of that prop's launch velocity at the contact instant.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanReachRelease {
  /** The variant's tag: `release`. */
  type: "release";
  /** The released prop. */
  prop: string;
}
