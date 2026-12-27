import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

import { statedRises } from "./statedRises";

/**
 * Heights over the foot of a flight at which its steps begin and end, from 0 to the
 * whole rise. Stated steps are stretched alike until they add up to it.
 *
 * @param count What `stepCount` answered for the same steps.
 */
export function stepHeights(
  rise: number, steps: IAutoMovieEnvironmentSteps, count: number,
): readonly number[] {
  const heights: number[] = [0];
  for (const height of statedRises(steps) ??
    [])
    heights.push(heights.at(-1)! + height);
  const total: number = heights.at(-1)!;
  return Array.from({ length: count + 1 }, (_, k) =>
    k === count ? rise : total ? heights[k]! * (rise / total) : rise * k / count,
  );
}
