import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type { IInsertSolidMeshPointsHit } from "./IInsertSolidMeshPointsHit";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/*
 * Locate every incident triangle by exact edge signs in the point's own cover:
 * the point keeps its stored phase and each corner is read at its lift relative
 * to the point's sheet in that triangle. A corner's represented phase there
 * depends only on its identity and that relative lift, so two triangles that
 * meet the point in one sheet read a shared side at the same two represented
 * points.
 */
export function insertSolidMeshPointsLocate(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
): IAutoMovieResult<IInsertSolidMeshPointsHit[], IAutoMovieGeometryError, null> {
  const hits: IInsertSolidMeshPointsHit[] = [];
  const pu: number = point[0];
  const pv: number = point[1];
  const phasePeriod: number = period ?? 0;
  for (let index: number = 0; index < triangles.length; index++) {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[index]!;
    const p0: Readonly<AutoMovieVector2Tuple> = vertices.get(
      triangle.vertices[0]!,
    )!;
    const p1: Readonly<AutoMovieVector2Tuple> = vertices.get(
      triangle.vertices[1]!,
    )!;
    const p2: Readonly<AutoMovieVector2Tuple> = vertices.get(
      triangle.vertices[2]!,
    )!;
    const u0: number = p0[0];
    const u1: number = p1[0];
    const u2: number = p2[0];
    if ((pu < u0 && pu < u1 && pu < u2) || (pu > u0 && pu > u1 && pu > u2))
      continue;
    const l0: number = triangle.lifts[0]!;
    const l1: number = triangle.lifts[1]!;
    const l2: number = triangle.lifts[2]!;
    const first: number = p0[1] + l0 * phasePeriod;
    const nearest: number =
      period === undefined ? 0 : Math.round((first - pv) / period);
    const startLift: number = period === undefined ? 0 : nearest - 1;
    const endLift: number = period === undefined ? 0 : nearest + 1;
    let contained: boolean = false;
    for (let lift: number = startLift; lift <= endLift; lift++) {
      const c0: AutoMovieVector2Tuple = [u0, p0[1] + (l0 - lift) * phasePeriod];
      const c1: AutoMovieVector2Tuple = [u1, p1[1] + (l1 - lift) * phasePeriod];
      const s0: number = orientSolidChart(c0, c1, point);
      if (s0 < 0) continue;
      const c2: AutoMovieVector2Tuple = [u2, p2[1] + (l2 - lift) * phasePeriod];
      const s1: number = orientSolidChart(c1, c2, point);
      if (s1 < 0) continue;
      const s2: number = orientSolidChart(c2, c0, point);
      if (s2 < 0) continue;
      if (contained)
        return refuseGeometry(
          "mesh",
          "interior point has ambiguous periodic triangle occurrences",
        );
      if ((s0 === 0 ? 1 : 0) + (s1 === 0 ? 1 : 0) + (s2 === 0 ? 1 : 0) > 1)
        return refuseGeometry(
          "mesh",
          "interior point coincides with another authoritative vertex",
        );
      hits.push({ index, lift, signs: [s0, s1, s2], chart: [c0, c1, c2] });
      contained = true;
    }
  }
  return { success: true, value: hits };
}
