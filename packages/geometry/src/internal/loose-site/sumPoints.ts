import type { IAutoMovieVector3 } from "@automovie/interface";

/** The weighted sum of consecutive world points. */
export function sumPoints(
  points: Float64Array,
  weights: Float64Array,
): IAutoMovieVector3 {
  const sum: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < weights.length; ++i)
    for (let axis: number = 0; axis < 3; ++axis)
      sum[axis]! += weights[i]! * points[3 * i + axis]!;
  return { x: sum[0], y: sum[1], z: sum[2] };
}
