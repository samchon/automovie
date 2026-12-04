import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * List a vector's components in X, Y, Z order.
 *
 * @param a The vector.
 * @returns A fresh tuple.
 */
export function toTuple(a: IAutoMovieVector3): AutoMovieVector3Tuple {
  return [a.x, a.y, a.z];
}
