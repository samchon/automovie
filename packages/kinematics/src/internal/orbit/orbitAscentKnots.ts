import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/** Retain an integrated flight as rows of a knot's seconds, its four states and their four rates. */
export function orbitAscentKnots(
  trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
): Float64Array {
  const { times } = trajectory;
  const knots: Float64Array = new Float64Array(times.length * 9);
  for (let index: number = 0; index < times.length; ++index) {
    const final: boolean = index === times.length - 1;
    const span = trajectory.interval!(times[final ? index - 1 : index]!);
    knots[index * 9] = times[index]!;
    knots.set(final ? span.endState : span.startState, index * 9 + 1);
    knots.set(final ? span.last : span.first, index * 9 + 5);
  }
  return knots;
}
