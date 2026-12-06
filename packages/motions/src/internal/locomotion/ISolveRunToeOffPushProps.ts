/**
 * The toe-off geometry a closed-form push solves.
 *
 * The ankle sits at `(ahead + z cos r - y sin r, height - z sin r - y cos r)`
 * from the hip when the foot turns `r` radians about its ball.
 */
export interface ISolveRunToeOffPushProps {
  /** The trailing ball's offset ahead of the hip, metres. */
  ahead: number;

  /** The landing height less the ball's height over the heel, metres. */
  height: number;

  /** The ankle's offset from the ball at no turn, ahead, metres. */
  z: number;

  /** The ankle's offset from the ball at no turn, up, metres. */
  y: number;

  /** The leg's contact length, metres. */
  contact: number;

  /** The push with a longer reach, degrees. */
  low: number;

  /** The push with a shorter reach, degrees. */
  high: number;

  /** The reach at a push, as the caller measures it. */
  reach: (degrees: number) => number;
}
