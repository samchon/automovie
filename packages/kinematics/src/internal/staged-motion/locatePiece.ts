import type { AutoMovieCompilerSide } from "@automovie/interface";

/**
 * The piece that is read at a second: from the right the last one that begins at or
 * before it, from the left the last one that begins before it, and the first where none
 * does.
 *
 * @param begins Seconds at which the pieces begin, rising.
 * @param count Number of pieces. What stands behind them in `begins` is not read.
 * @reference [Cocos Engine](https://github.com/cocos/cocos-engine): single binary search over a shared time array.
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
