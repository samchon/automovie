import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * Prepare an angle held within its box; 0 without one.
 */
export function prepareBoxed(
  range: IAutoMovieAngleRange | null,
): (angle: number) => number {
  if (range === null) return (): number => 0;
  const { min, max } = range;
  return (angle: number): number => Math.min(max, Math.max(min, angle));
}
