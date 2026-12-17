import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";

/** Check each displayed Hermite height at its endpoints and stationary points. */
export function orbitAscentIntegratedMinimum(
  trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
  leavesPad: boolean,
): number {
  let minimum: number = Infinity;
  for (let index: number = 0; index + 1 < trajectory.times.length; ++index) {
    const { start, end, startState, endState, first, last }: IAutoMovieMotionTrajectoryInterval =
      trajectory.interval!(trajectory.times[index]!);
    const initial: number = startState[1]!;
    const terminal: number = endState[1]!;
    const outgoing: number = (end - start) * first[1]!;
    const incoming: number = (end - start) * last[1]!;
    const a: number = 2 * (initial - terminal) + outgoing + incoming;
    const b: number = 3 * (terminal - initial) - 2 * outgoing - incoming;
    // Overflowed cubic coefficients have no bound; admission reads it as overflow.
    if (
      [initial, terminal, outgoing, incoming, a, b].some((
      value: number,
    ): boolean => Math.abs(value) === Infinity)
    )
      return Infinity;
    const departing: boolean = leavesPad && index === 0;
    if (!departing) minimum = Math.min(minimum, initial);
    minimum = Math.min(minimum, terminal);
    if ((departing || initial > 0) && terminal > 0 &&
      initial + outgoing / 3 >= 0 && terminal - incoming / 3 >= 0)
      continue;
    for (
      const u of
      AutoMovieCoreMath.polynomialUnitRoots([outgoing, 2 * b, 3 * a])
    )
      if (u > 0 && u < 1)
        minimum = Math.min(minimum, ((a * u + b) * u + outgoing) * u + initial);
  }
  return minimum;
}
