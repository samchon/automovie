import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";
import * as AutoMovieGeometryPlanarIntersectionOperations from "../../operations/AutoMovieGeometryPlanarIntersectionOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import { probeSolidMesh } from "../solid-chart-mesh/probeSolidMesh";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import { solidMeshPlanCentroid } from "./solidMeshPlanCentroid";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const pointInTupleRing = AutoMovieGeometryPlanarIntersectionOperations.pointInTupleRing;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/**
 * Keep the walks whose left side is kept, in walk order.
 *
 * Exact ray parity tells finite outer walks from holes. `probeIndex`, when
 * given, indexes exactly `edges`.
 */
export function solidMeshPlanClassify(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  walks: readonly IAutoMovieSolidMeshIncidence.IWalk[],
  keeps: (u: number, v: number) => boolean,
  period: number | undefined,
  probeIndex: ISolidMeshProbeIndex | undefined,
): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> {
  const result: ISolidMeshPlanComponent[] = [];
  for (const walk of walks) {
    const points: Readonly<AutoMovieVector2Tuple>[] = walk.vertices.map(
      (id: number, index: number): Readonly<AutoMovieVector2Tuple> => [
        vertices.get(id)![0],
        vertices.get(id)![1] + walk.lifts[index]! * (period ?? 0),
      ],
    );
    if (
      walk.winding === 0 &&
      points.length === 3 &&
      new Set(walk.vertices).size === 3 &&
      orientSolidChart(points[0]!, points[1]!, points[2]!) > 0
    ) {
      const strict: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null> =
        solidMeshPlanCentroid(points);
      if (!strict.success)
        return mapGeometryFailureReason(strict, (reason) =>
          `arrangement face: ${reason}; original vertices ${walk.vertices.join("/")}; cover ${JSON.stringify(points)}`,
        );
    }
    const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null> =
      probeSolidMesh(vertices, edges, walk, period, probeIndex);
    if (!probed.success) return probed;
    const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
    if (!keeps(probe[0], probe[1])) continue;
    result.push({
      walk,
      outer:
        walk.winding === 0 && pointInTupleRing(points, probe[0], probe[1]),
    });
  }
  return { success: true, value: result };
}
