import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A sampled translation channel's value as a vector.
 */
export function vectorOf(value: readonly number[]): IAutoMovieVector3 {
  return {
    x: value[0]!,
    y: value[1]!,
    z: value[2]!,
  };
}
