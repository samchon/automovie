import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The neck and head turns that face a target or bring the muzzle onto it, in
 * closed form.
 *
 * The neck is one bar from its root on the trunk to the poll and the head one
 * bar from the poll to the nose, the shared quadruped's rig. Both are turned in
 * the trunk's own frame by a yaw about its vertical and a pitch in the turned
 * vertical plane, so the head never rolls. A reach is the two-link triangle
 * from the neck's root to the target with the poll bent upward (law of
 * cosines), the head's link running from the poll through the nose to the
 * muzzle's surface plus the held clearance; a target outside the triangle's
 * band is refused with that band, never clamped (the motion skill's reach
 * rule).
 */
/**
 * The current neck and head bars and the trunk's turn, in model space.
 */
export interface IEquineHeadReachBars {
  /**
   * The neck's root, its bar's origin.
   */
  root: IAutoMovieVector3;

  /**
   * The neck bar's rotation.
   */
  neck: IAutoMovieQuaternion;

  /**
   * The poll, the head bar's origin.
   */
  poll: IAutoMovieVector3;

  /**
   * The head bar's rotation.
   */
  head: IAutoMovieQuaternion;

  /**
   * The head's link from the poll to the muzzle's surface, metres: the head
   * bar's length plus its radius.
   */
  muzzle: number;

  /**
   * The trunk's rotation from its rest.
   */
  body: IAutoMovieQuaternion;
}
