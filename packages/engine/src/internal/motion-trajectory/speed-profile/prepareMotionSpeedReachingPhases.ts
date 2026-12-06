import type { IMotionSpeedReaching } from "./IMotionSpeedReaching";

/**
 * The phases that reach a new maximum and their endpoints: a hold repeats an
 * endpoint, and roundoff can make a nominally empty cruise end before its
 * acceleration phase.
 */
export function prepareMotionSpeedReachingPhases(all: readonly number[]): IMotionSpeedReaching {
  const ends: number[] = [];
  const phases: number[] = [];
  for (const [index, end] of all.entries()) {
    const previous: number | undefined = ends[ends.length - 1];
    if (previous !== undefined && end <= previous)
      continue;
    ends.push(end);
    phases.push(index);
  }
  return { ends, phases };
}
