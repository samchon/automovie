import type { IAutoMovieMotionHumanForce } from "@automovie/interface";

/** When a constant pull breaks a base: the inverse of `breaking`. */
export function readHumanForceBreakingTime(
  props: IAutoMovieMotionHumanForce.IBrokenProps,
): number {
  const { mass, frequency, edge, force } = props;
  if (force <= 0) return Number.POSITIVE_INFINITY;
  return (
    Math.log1p((edge * mass * frequency * frequency) / force) / frequency
  );
}
