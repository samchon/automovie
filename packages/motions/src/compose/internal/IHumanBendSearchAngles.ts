/*
 * The elbow search of `AutoMovieMotionHumanBend`: the swivel sweep of a hand
 * goal's elbow over its circle, each place read for its joints' overshoot, the
 * forearm's clearance of the body and its strain, and the best place under a
 * ranking the caller gives. The rule of an allowed place and the strain's terms
 * are stated on `AutoMovieMotionHumanBend.prepareSolve`.
 */

/*
 * Three clinical angles of a joint, degrees.
 */
export interface IHumanBendSearchAngles {
  /*
   * Flexion.
   */
  flexion: number;

  /*
   * Abduction.
   */
  abduction: number;

  /*
   * Twist.
   */
  twist: number;
}
