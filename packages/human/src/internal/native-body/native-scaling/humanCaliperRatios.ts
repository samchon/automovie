import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanNativeFields,
} from "@automovie/interface";

/**
 * Independent dimensionless depth/breadth ratios; the caller owns positive
 * input admission.
 */
export function humanCaliperRatios(
  a: IAutoMovieHumanNativeFields.ISize,
  b: IAutoMovieHumanNativeFields.ISize,
): AutoMovieVector2Tuple {
  return [a.depth / b.depth, a.breadth / b.breadth];
}
