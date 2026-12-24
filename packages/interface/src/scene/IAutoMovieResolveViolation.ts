import type { IAutoMovieClampViolation } from "./IAutoMovieClampViolation";

/** A value beyond its bound in this frame, with the channel that it belongs to. */
export interface IAutoMovieResolveViolation extends IAutoMovieClampViolation {
  /** The {@link channelKey} of the channel. */
  channel: string;

  /**
   * Id of the profile whose bound limit fired, when the limit arrived through
   * {@link IAutoMovieResolveInput.profiles}; absent for a directly-passed limit.
   * Lets a correction round say "the door profile's hinge range did this"
   * instead of pointing at an anonymous bound.
   */
  profile?: string;

  /**
   * The value stands beyond its bound, because a driver of the world wrote it
   * after the limits. Absent, the value was clamped.
   */
  open?: true;
}
