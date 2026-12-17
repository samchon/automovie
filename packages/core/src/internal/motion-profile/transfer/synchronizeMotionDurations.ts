import type { AutoMovieCoreMotionProfile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";

/**
 * Find the earliest duration every participant can take.
 *
 * Follows ruckig 14c9814, `include/ruckig/calculator_target.hpp`,
 * `TargetCalculator::synchronize`, MIT: the common duration is a participant's
 * minimum, the right end of a blocked interval or the requested least, and the
 * first of these that no participant blocks is taken. An interval blocks only
 * its interior (`include/ruckig/block.hpp`, `Block::is_blocked`). An infinite
 * right end is never a candidate, so `undefined` says no duration remains.
 */
export function synchronizeMotionDurations(
  demands: readonly AutoMovieCoreMotionProfile.IDurationDemand[],
  least: number,
): number | undefined {
  let time: number = demands.reduce(
    (
      latest: number,
      demand: AutoMovieCoreMotionProfile.IDurationDemand,
    ): number => Math.max(latest, demand.least),
    least,
  );
  // In order of left ends one pass suffices: once the time reaches no further
  // than an interval's left end, it reaches no later interval either.
  const intervals: AutoMovieCoreMotionProfile.IBlockedDuration[] = demands
    .flatMap(
      (
        demand: AutoMovieCoreMotionProfile.IDurationDemand,
      ): readonly AutoMovieCoreMotionProfile.IBlockedDuration[] =>
        demand.blocked ?? [],
    )
    .sort(
      (
        a: AutoMovieCoreMotionProfile.IBlockedDuration,
        b: AutoMovieCoreMotionProfile.IBlockedDuration,
      ): number => a.left - b.left,
    );
  for (const { left, right } of intervals)
    if (left < time && time < (right ?? Infinity)) {
      if (right === null) return undefined;
      time = right;
    }
  return time;
}
