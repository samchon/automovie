import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * Even-odd ray test of a point against a ring.
 */
export function inside(
  point: AutoMovieVector2Tuple,
  ring: readonly AutoMovieVector2Tuple[],
): boolean {
  let crossings: boolean = false;
  for (
    let i: number = 0, j: number = ring.length - 1;
    i < ring.length;
    j = i++
  ) {
    const a: AutoMovieVector2Tuple = ring[i]!;
    const b: AutoMovieVector2Tuple = ring[j]!;
    if (
      a[1] > point[1] !== b[1] > point[1] &&
      point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      crossings = !crossings;
  }
  return crossings;
}
