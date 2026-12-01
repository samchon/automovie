import type { ITrajectoryHumanElbowPathStretch } from "./ITrajectoryHumanElbowPathStretch";

/*
 * The stretch about a vanishing knot: from the plan's instant (or the
 * trajectory's first knot) at or before the knot before it, to the plan's
 * instant (or the trajectory's last knot) at or after it, within the knots that
 * hold the arm's goal.
 * Parameter times: The trajectory's knots, seconds.
 * Parameter at: The vanishing knot's index, at least 1.
 * Parameter instants: The plan's instants, seconds.
 * Parameter held: Whether the plan writes the arm's goal at a knot.
 * Returns: The stretch.
 */
export function trajectoryHumanElbowPathStretch(
  times: readonly number[],
  at: number,
  instants: readonly number[],
  held: (index: number) => boolean,
): ITrajectoryHumanElbowPathStretch {
  let from: number = at - 1;
  while (from > 0 && !instants.includes(times[from]!) && held(from - 1)) --from;
  let to: number = at;
  while (
    to < times.length - 1 &&
    !instants.includes(times[to]!) &&
    held(to + 1)
  )
    ++to;
  return { from, to };
}
