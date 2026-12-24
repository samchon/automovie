import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";

import { copy } from "./copy";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";

/**
 * Copy the declaration of an axis prepared by `from`.
 *
 * Returns `null` for any other axis.
 */
export function source(
  axis: IAutoMovieViewAxis.IAxis,
): IAutoMovieConstructionParallelAxis | null {
  return axis.parallel === undefined ? null : copy(axis.parallel);
}
