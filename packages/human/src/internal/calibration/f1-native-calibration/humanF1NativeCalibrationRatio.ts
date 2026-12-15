import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

import "../../../generation/f1/AutoMovieHumanF1NativeSites";

/**
 * Independent dimensionless depth/breadth ratios; the caller owns positive
 * input admission.
 */
export function humanF1NativeCalibrationRatio(a: IAutoMovieHumanF1NativeLaw.ISize, b: IAutoMovieHumanF1NativeLaw.ISize): AutoMovieVector2Tuple {
  return [a.depth / b.depth, a.breadth / b.breadth];
}
