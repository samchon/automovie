import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Smooth noise in `[-1, 1]` that shifts the outline of a mark.
 *
 * Each octave is a pair of plane waves across each other. Read at a place
 * measured in mark radii and offset by a random vector per mark, it gives every
 * mark an outline of its own that needs no frame on the surface and stays the
 * same at any size.
 *
 * ESTIMATE: the wave numbers and their shares, chosen so that the lowest octave
 * bends the whole outline and the highest frays it.
 *
 * @param x Place over the radius, first axis.
 * @param y Second axis.
 * @param z Third axis.
 */
export function rippleHumanSkinMark(x: number, y: number, z: number): number {
  let sum: number = 0;
  for (let w: number = 0; w < WAVES.length; w += 4)
    sum += WAVES[w + 3]! *
      AutoMovieGeometryMath.sin(WAVES[w]! * x + WAVES[w + 1]! * y + WAVES[w + 2]! * z);
  return sum;
}

/** Wave vector per mark radius and share of each wave. The shares sum to one. */
const WAVES: readonly number[] = [
  1.52, 1.13, -0.86, 0.24, -0.94, 1.27, 1.39, 0.24, 2.71, -3.12, 1.94, 0.13,
  3.21, 1.87, -2.76, 0.13, -5.63, 6.42, 5.21, 0.08, 7.12, 3.95, 5.84, 0.08,
  13.1, -11.7, 9.4, 0.05, -8.9, -14.2, 12.3, 0.05,
];
