import type { IAutoMovieConstructionParallelAxis, IAutoMovieViewAxis } from "@automovie/interface";

import { copy } from "./copy";

export function source(
  axis: IAutoMovieViewAxis.IAxis,
): IAutoMovieConstructionParallelAxis | null {
  return axis.parallel === undefined ? null : copy(axis.parallel);
}
