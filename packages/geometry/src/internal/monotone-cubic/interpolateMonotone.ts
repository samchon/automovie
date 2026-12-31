import type { IAutoMovieInterpolateMonotone } from "@automovie/interface";

import { prepareMonotone } from "./prepareMonotone";

/** Build a shape-preserving cubic interpolant using Fritsch and Carlson (1980). */
export function interpolateMonotone(
  props: IAutoMovieInterpolateMonotone.IProps,
): (x: number) => number {
  return prepareMonotone(props).value;
}
