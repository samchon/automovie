import type { IAutoMovieVector3 } from "@automovie/interface";

/** The vector whose x stands at `offset`. */
export function clipPlaceAt(
  numbers: Float64Array,
  offset: number,
): IAutoMovieVector3 {
  return {
    x: numbers[offset]!,
    y: numbers[offset + 1]!,
    z: numbers[offset + 2]!,
  };
}
