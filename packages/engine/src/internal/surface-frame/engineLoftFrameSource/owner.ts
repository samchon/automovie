import type { IAutoMovieLoftChain, IAutoMovieViewAxis } from "@automovie/interface";

import { validate } from "./validate";

/*
 * Validate both explicit records and distinguish a common source from an
 * ordinary mixed-source boundary.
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
