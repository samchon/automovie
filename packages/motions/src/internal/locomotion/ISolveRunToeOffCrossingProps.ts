/**
 * The toe-off geometry whose crossing a closed form finds.
 *
 * With the foot turned `r` radians about its ball, the ankle lies
 * `ahead + z cos r - y sin r` ahead of the hip and
 * `height - z sin r - y cos r` below it.
 */
export interface ISolveRunToeOffCrossingProps {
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
}
