import type {
  IAutoMovieLoftChain,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { validate } from "./validate";

/**
 * Validate both explicit records of a span.
 *
 * Distinguishes a common source from a mixed-source boundary.
 */
export function owner(
  a: IAutoMovieLoftChain.ILayer,
  b: IAutoMovieLoftChain.ILayer,
): IAutoMovieViewAxis.IAxis | null {
  validate(a);
  validate(b);
  return a.frameSource !== undefined &&
    b.frameSource !== undefined &&
    a.frameSource.axis === b.frameSource.axis
    ? a.frameSource.axis
    : null;
}
