import type { IAutoMovieVector3 } from "@automovie/interface";

/** The product of `v` with three numbers that begin at `offset`. */
export function mixNumbers(
  numbers: Float64Array,
  offset: number,
  v: IAutoMovieVector3,
): number {
  return v.x * numbers[offset]! +
    v.y * numbers[offset +
    1]! +
    v.z * numbers[offset +
    2]!;
}
