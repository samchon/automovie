import type { IAutoMovieSuperposeMinimumJerk } from "@automovie/interface";

/**
 * A reader of a unit's ratio at a second, or of its refusal.
 */
export function prepareMotionUnitRatio({
  start,
  end,
}: IAutoMovieSuperposeMinimumJerk.IUnit): (t: number) => number {
  const duration: number = end - start;
  if (duration <= 0)
    return (): never => {
    throw new Error("A minimum-jerk unit's duration is positive");
  };
  return (t: number): number => (t - start) / duration;
}
