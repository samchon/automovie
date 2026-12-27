import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

/**
 * Find the part of a single timeline at a second. The intervals follow one
 * another without overlap except at their ends. At a shared end take the first
 * part from the left, the last from the right, even for zero-length parts.
 *
 * @reference [Ruckig](https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/trajectory.hpp): binary search over trajectory sections.
 */
export function partAt<Part extends { readonly interval: IAutoMovieMotionInterval }>(
  parts: readonly Part[],
  second: number,
  side: AutoMovieCompilerSide,
): Part | null {
  let low: number = 0;
  let high: number = parts.length;
  while (low < high) {
    const middle: number = low + Math.floor((high - low) / 2);
    const { start, end } = parts[middle]!.interval;
    if (side === "left" ? end < second : start <= second) low = middle + 1;
    else high = middle;
  }
  const part: Part | undefined = parts[side === "left" ? low : low - 1];
  return part && part.interval.start <= second && second <= part.interval.end
    ? part
    : null;
}
