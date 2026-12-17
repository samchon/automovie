import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Eight outline points whose opposite cardinal corners meet the stated width and
 * depth.
 */
const OCTAGON: readonly (readonly [number, number])[] = [
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
];

/** An eight-sided section of a loft, `width` by `depth` at height `y`. */
export function scenicOctagon(
  width: number,
  depth: number,
  y: number,
): readonly IAutoMovieVector3[] {
  return OCTAGON.map(([x, z]) => ({
    x: (x * width) / 2,
    y,
    z: (z * depth) / 2,
  }));
}
