import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Side of a part that a place of the scalp lies on.
 *
 * The nearest stretch of the line decides. In front the line goes on to the
 * face, and behind its end both sides mix.
 *
 * @param line Unit directions of the part from front to back.
 * @param at Direction of the place, unit length.
 * @returns One to the right of the line's way, minus one to its left, zero behind.
 */
export function partHumanHairDesign(
  line: readonly AutoMovieVector3Tuple[],
  at: ArrayLike<number>,
): number {
  let least: number = Infinity;
  let side: number = 0;
  for (let i: number = 1; i < line.length; ++i) {
    const a: AutoMovieVector3Tuple = line[i - 1]!;
    const b: AutoMovieVector3Tuple = line[i]!;
    const way: AutoMovieVector3Tuple = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const from: AutoMovieVector3Tuple = [
      at[0]! - a[0],
      at[1]! - a[1],
      at[2]! - a[2],
    ];
    const along: number =
      (from[0] * way[0] +
        from[1] * way[1] +
        from[2] * way[2]) /
        (way[0] * way[0] +
        way[1] * way[1] +
        way[2] * way[2]);
    const t: number = Math.min(1, Math.max(0, along));
    const [x, y, z]: AutoMovieVector3Tuple = [
      from[0] - t * way[0],
      from[1] - t * way[1],
      from[2] - t * way[2],
    ];
    // The squares have the order of the distances.
    const square: number = x * x + y * y + z * z;
    if (square >= least) continue;
    least = square;
    const across: number = at[0]! * (a[1] * b[2] -
      a[2] * b[1]) + at[1]! * (a[2] * b[0] -
      a[0] * b[2]) +
      at[2]! * (a[0] * b[1] - a[1] * b[0]);
    side = i === line.length - 1 && along > 1 ? 0 : across >= 0 ? 1 : -1;
  }
  return side;
}
