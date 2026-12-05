/**
 * A trajectory's interpolant between its waypoints and subdivision of the
 * intervals whose played geometry fails admission.
 *
 * The arms are played back, and read between waypoints, on one minimum-jerk
 * path through the waypoints (`hermite`). ``planHumanArmTrajectoryStretch`` reads the
 * actual sites and clearances on the frame grid, then splits intervals where
 * the trajectory fails. An interval that holds no inner frame is already at
 * frame resolution.
 *
 * The waypoints, as instants of the frame grid, with each given interval split
 * at the grid instant in its middle. Waypoints that are grid instants stay grid
 * instants however often they are split, so where every grid instant of a
 * stretch is a waypoint, what the waypoints are bounded by is what the grid
 * reads.
 * Parameter knots: The waypoints' indices in the frame grid, ascending.
 * Parameter split: The intervals, by their first waypoint; an interval that
 * holds no grid instant is left as it is.
 * Returns: The indices, ascending.
 */
export function splitHumanArmWaypoints(
  knots: readonly number[],
  split: readonly number[],
): number[] {
  // An interval given twice is split once.
  const middles: number[] = split
    .flatMap((k: number): number[] =>
      knots[k + 1]! - knots[k]! >= 2
        ? [Math.floor((knots[k]! + knots[k + 1]!) / 2)]
        : [],
    )
    .sort((a: number, b: number): number => a - b)
    .filter(
      (middle: number, at: number, all: number[]): boolean =>
        at === 0 || middle !== all[at - 1],
    );
  return [...knots, ...middles].sort((a: number, b: number): number => a - b);
}
