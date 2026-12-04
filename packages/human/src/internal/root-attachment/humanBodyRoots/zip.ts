import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { seam } from "./seam";

export function zip(
  mesh: IAutoMovieHumanLoftMesh.IContext,
  inner: readonly number[],
  innerCharts: readonly [number, number][],
  outer: readonly number[],
  outerCharts: readonly [number, number][],
  period?: number,
): void {
  return seam(mesh, inner, innerCharts, outer, outerCharts, period);
}
