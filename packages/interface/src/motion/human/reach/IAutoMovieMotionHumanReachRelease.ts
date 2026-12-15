/**
 * A prop released at the contact (a throw, a pass): the speed at contact is
 * the magnitude of that prop's launch velocity at the contact instant.
 */
export interface IAutoMovieMotionHumanReachRelease {
  /** The variant's tag: `release`. */
  type: "release";
  /** The released prop. */
  prop: string;
}
