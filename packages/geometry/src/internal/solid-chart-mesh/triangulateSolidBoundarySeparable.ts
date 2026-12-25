import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryRepresented } from "./triangulateSolidBoundaryRepresented";

const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/*
 * Do not cut a boxed original point off behind a diagonal with no represented
 * strict triangle.
 */
export function triangulateSolidBoundarySeparable(
  a: ITriangulateSolidBoundaryCorner,
  b: ITriangulateSolidBoundaryCorner,
  point: ITriangulateSolidBoundaryCorner,
  period: number | undefined,
  indexed: boolean,
  phaseLimit: number,
): boolean {
  if (
    point.point[0] < Math.min(a.point[0], b.point[0]) ||
    point.point[0] > Math.max(a.point[0], b.point[0]) ||
    point.point[1] < Math.min(a.point[1], b.point[1]) ||
    point.point[1] > Math.max(a.point[1], b.point[1])
  )
    return true;
  const side: number = orientSolidChart(a.point, b.point, point.point);
  if (side === 0) return false;
  return side > 0
    ? triangulateSolidBoundaryRepresented(
        a,
        b,
        point,
        period,
        indexed,
        phaseLimit,
      )
    : triangulateSolidBoundaryRepresented(
        b,
        a,
        point,
        period,
        indexed,
        phaseLimit,
      );
}
