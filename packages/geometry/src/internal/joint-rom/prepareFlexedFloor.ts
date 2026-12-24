import type {
  IAutoMovieAngleRange,
  IAutoMovieFlexedCeiling,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

/**
 * Prepare the least value of an axis that falls with flexion: the interval's `min`
 * lowered linearly by the coupling's `min` up to its flexion and held beyond. It
 * is the other side of `prepareFlexedCeiling`. `null` when the axis is immobile or
 * its coupling states no `min`.
 *
 * The projections of the older solvers read the interval's own least value instead, so
 * they stay inside of this range.
 */
export function prepareFlexedFloor(
  constraint: IAutoMovieJointConstraint,
  axis: "abduction" | "twist",
): ((flexion: number | null) => number) | null {
  const allowed: IAutoMovieAngleRange | null = constraint[axis];
  const flexed: IAutoMovieFlexedCeiling | null | undefined =
    axis === "abduction" ? constraint.abductionFlexed : constraint.twistFlexed;
  if (allowed === null || flexed?.min === undefined) return null;
  const { flexion: full, min } = flexed;
  return (flexion: number | null): number =>
    allowed.min + (min - allowed.min) * Math.min(1, Math.max(0, (flexion ?? 0) / full));
}
