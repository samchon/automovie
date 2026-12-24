import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";

import type { IStep } from "./IStep";

/**
 * Prepare the value that a series of steps gives a quantity that starts at 0.
 *
 * Steps that overlap add up, which joins a movement to the one that takes over
 * before it has finished without a jump in speed or acceleration: Flash and
 * Henis 1991, J. Cogn. Neurosci. 3:220 found that people change the goal of a
 * running movement in this way.
 *
 * @param steps The steps by their start.
 */
export function prepareSteps(
  steps: readonly IStep[],
): (
  second: number,
) => number {
  const { share } = Sampling.prepareMinimumJerk();
  // The first step still running when step `i` starts, and all changes before it.
  const running: number[] = [];
  const settled: number[] = [];
  let first: number = 0;
  let sum: number = 0;
  for (const { start } of steps) {
    // A step that ends early waits behind a longer one that started before it.
    while (first < running.length && steps[first]!.end <= start)
      sum += steps[first++]!.change;
    running.push(first);
    settled.push(sum);
  }
  return (second: number): number => {
    let low: number = 0, high: number = steps.length;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (steps[middle]!.start <= second) low = middle + 1;
      else high = middle;
    }
    if (!low) return 0;
    let value: number = settled[low - 1]!;
    for (let i = running[low - 1]!; i < low; ++i) {
      const { start, end, change }: IStep = steps[i]!;
      value += change * share((second - start) / (end - start));
    }
    return value;
  };
}
