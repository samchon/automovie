import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A sampled three-component channel value, or the rest value without one.
 */
export function readSampledVector(
  value: readonly number[] | undefined,
  rest: IAutoMovieVector3,
): IAutoMovieVector3 {
  return value === undefined
    ? rest
    : { x: value[0]!, y: value[1]!, z: value[2]! };
}
