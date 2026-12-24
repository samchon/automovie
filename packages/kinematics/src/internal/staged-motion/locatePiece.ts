import type { AutoMovieCompilerSide } from "@automovie/interface";

/**
 * The piece that is read at a second: from the right the last one that begins at or
 * before it, from the left the last one that begins before it, and the first where none
 * does.
 *
 * @param begins Seconds at which the pieces begin, rising.
 * @param count Number of pieces. What stands behind them in `begins` is not read.
 * @reference Cocos Engine `14bdffb9` (MIT), `cocos/core/curves/keys-shared-curves.ts`
 *   43-148: one search in a list of times for all curves that share it. Its times of 32
 *   bits and its tolerance between two times are not taken, because both would move an
 *   event.
 */
export function locatePiece(
  begins: Float64Array,
  count: number,
  second: number,
  side: AutoMovieCompilerSide,
): number {
  let low: number = 0;
  let high: number = count - 1;
  while (low < high) {
    const middle: number = (low + high + 1) >> 1;
    if (side === "right" ? begins[middle]! <= second : begins[middle]! < second)
      low = middle;
    else high = middle - 1;
  }
  return low;
}
