import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The quaternion whose x stands at `offset`. */
export function quaternionAt(
  numbers: Float64Array,
  offset: number,
): IAutoMovieQuaternion {
  return {
    x: numbers[offset]!,
    y: numbers[offset + 1]!,
    z: numbers[offset + 2]!,
    w: numbers[offset + 3]!,
  };
}
