import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The solved Cartesian points, indexed as in the reference.
 *
 * @param n How many.
 * @returns The reader of the points from the coordinates.
 */
export function prepareInteractionMeshPoints(
  n: number,
): (
  x: Float64Array,
) => IAutoMovieVector3[] {
  return (x: Float64Array): IAutoMovieVector3[] =>
    Array.from(
      { length: n },
      (_: unknown, i: number): IAutoMovieVector3 => ({
        x: x[3 * i]!,
        y: x[3 * i + 1]!,
        z: x[3 * i + 2]!,
      }),
    );
}
