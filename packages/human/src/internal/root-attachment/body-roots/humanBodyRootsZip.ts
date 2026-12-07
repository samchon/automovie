import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { humanBodyRootsSeam } from "./humanBodyRootsSeam";

/** {@link seam}, for openings. */
export function humanBodyRootsZip(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  inner: readonly number[],
  innerCharts: readonly [number, number][],
  outer: readonly number[],
  outerCharts: readonly [number, number][],
  period?: number,
): void {
  return humanBodyRootsSeam(
    mesh,
    inner,
    innerCharts,
    outer,
    outerCharts,
    period,
  );
}
