import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import { insertSolidMeshPoints } from "../solid-chart-mesh/insertSolidMeshPoints";
import { legalizeSolidMesh } from "../solid-chart-mesh/legalizeSolidMesh";
import { triangulateSolidBoundary } from "../solid-chart-mesh/triangulateSolidBoundary";
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import { regionSolidMesh } from "../solid-construction/regionSolidMesh";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import { solidMeshPlanCentroid } from "./solidMeshPlanCentroid";
import { solidMeshPlanJoin } from "./solidMeshPlanJoin";
import { solidMeshPlanRefused } from "./solidMeshPlanRefused";

const mapGeometryFailureReason = AutoMovieGeometryResultOperations.mapGeometryFailureReason;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;
const solidMeshConstraintsSplit = AutoMovieGeometrySolidMeshOperations.solidMeshConstraintsSplit;

export function solidMeshPlanTriangulate(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  keeps: (u: number, v: number) => boolean,
  period?: number,
  indexed: boolean = false,
  occupied?: ReadonlySet<string>,
  scale: number = 1,
  local?: IAutoMovieSolidMeshPlan.LocalMetric,
  profiler?: IRealizationProfiler,
  family: string = "mesh",
): IAutoMovieSolidMeshPlan.IResult {
  const splitResult: IAutoMovieResult<IAutoMovieSolidMeshConstraints.IEdge[], IAutoMovieGeometryError, null> =
    profiler === undefined
      ? solidMeshConstraintsSplit(vertices, constraints, period)
      : profiler.measure(
          "mesh.constraints",
          family,
          "face",
          (): IAutoMovieResult<IAutoMovieSolidMeshConstraints.IEdge[], IAutoMovieGeometryError, null> =>
            solidMeshConstraintsSplit(vertices, constraints, period),
        );
  if (!splitResult.success) return solidMeshPlanRefused(splitResult);
  const split: IAutoMovieSolidMeshConstraints.IEdge[] = splitResult.value;
  const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [...split];
  if (vertices.size === 0)
    return { success: true, value: { triangles: [], constraints: split } };

  let maxId: number = -1;
  let denseVerts: boolean = true;
  for (const [id] of vertices) {
    if (!Number.isInteger(id) || id < 0) denseVerts = false;
    if (id > maxId) maxId = id;
  }
  const useDense: boolean =
    denseVerts && maxId >= 0 && maxId <= Math.max(4096, vertices.size * 4);
  const vertU: Float64Array | null = useDense
    ? new Float64Array(maxId + 1)
    : null;
  const vertV: Float64Array | null = useDense
    ? new Float64Array(maxId + 1)
    : null;
  if (useDense) {
    const vu: Float64Array = vertU!;
    const vv: Float64Array = vertV!;
    for (const [id, pt] of vertices) {
      vu[id] = pt[0];
      vv[id] = pt[1];
    }
  }
  const phasePeriod: number = period ?? 0;
  const sc0: AutoMovieVector2Tuple = [0, 0];
  const sc1: AutoMovieVector2Tuple = [0, 0];
  const sc2: AutoMovieVector2Tuple = [0, 0];
  const scProbe: AutoMovieVector2Tuple = [0, 0];

  function loadCover(triangle: IAutoMovieSolidMeshPlan.ITriangle): void {
    const v0: number = triangle.vertices[0];
    const v1: number = triangle.vertices[1];
    const v2: number = triangle.vertices[2];
    if (vertU !== null) {
      sc0[0] = vertU[v0]!;
      sc0[1] = vertV![v0]! + triangle.lifts[0] * phasePeriod;
      sc1[0] = vertU[v1]!;
      sc1[1] = vertV![v1]! + triangle.lifts[1] * phasePeriod;
      sc2[0] = vertU[v2]!;
      sc2[1] = vertV![v2]! + triangle.lifts[2] * phasePeriod;
    } else {
      const p0: Readonly<AutoMovieVector2Tuple> = vertices.get(v0)!;
      const p1: Readonly<AutoMovieVector2Tuple> = vertices.get(v1)!;
      const p2: Readonly<AutoMovieVector2Tuple> = vertices.get(v2)!;
      sc0[0] = p0[0];
      sc0[1] = p0[1] + triangle.lifts[0] * phasePeriod;
      sc1[0] = p1[0];
      sc1[1] = p1[1] + triangle.lifts[1] * phasePeriod;
      sc2[0] = p2[0];
      sc2[1] = p2[1] + triangle.lifts[2] * phasePeriod;
    }
  }

  function coverSnapshot(
    triangle: IAutoMovieSolidMeshPlan.ITriangle,
  ): Readonly<AutoMovieVector2Tuple>[] {
    loadCover(triangle);
    return [
      [sc0[0], sc0[1]],
      [sc1[0], sc1[1]],
      [sc2[0], sc2[1]],
    ];
  }

  function strictCentroid(
    triangle: IAutoMovieSolidMeshPlan.ITriangle,
  ): boolean {
    loadCover(triangle);
    scProbe[0] = sc0[0] / 3 + sc1[0] / 3 + sc2[0] / 3;
    scProbe[1] = sc0[1] / 3 + sc1[1] / 3 + sc2[1] / 3;
    return (
      orientSolidChart(sc0, sc1, scProbe) > 0 &&
      orientSolidChart(sc1, sc2, scProbe) > 0 &&
      orientSolidChart(sc2, sc0, scProbe) > 0
    );
  }

  const bridged: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> =
    profiler === undefined
      ? solidMeshPlanJoin(vertices, edges, keeps, period, occupied, scale)
      : profiler.measure(
          "mesh.components",
          family,
          "face",
          (): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> =>
            solidMeshPlanJoin(vertices, edges, keeps, period, occupied, scale),
        );
  if (!bridged.success) return bridged;
  const boundaries: ISolidMeshPlanComponent[] = bridged.value;
  const triangulated: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieSolidMeshPlan.IError, null> =
    ((): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieSolidMeshPlan.IError, null> => {
      function runTriangulate(): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieSolidMeshPlan.IError, null> {
        const list: IAutoMovieSolidMeshPlan.ITriangle[] = [];
        for (let bi: number = 0; bi < boundaries.length; ++bi) {
          const component: ISolidMeshPlanComponent = boundaries[bi]!;
          const made: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =
            triangulateSolidBoundary(
              vertices,
              component.walk,
              period,
              indexed,
              occupied,
            );
          if (!made.success) return solidMeshPlanRefused(made);
          const madeList: IAutoMovieSolidMeshPlan.ITriangle[] = made.value;
          for (let ti: number = 0; ti < madeList.length; ++ti) {
            const triangle: IAutoMovieSolidMeshPlan.ITriangle = madeList[ti]!;
            if (!strictCentroid(triangle)) {
              const points: Readonly<AutoMovieVector2Tuple>[] = coverSnapshot(triangle);
              const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null> =
                solidMeshPlanCentroid(points);
              if (!probed.success)
                return solidMeshPlanRefused(
                  mapGeometryFailureReason(probed, (reason) =>
                    `boundary ear: ${reason}; original vertices ${triangle.vertices.join("/")}; cover ${JSON.stringify(points)}`,
                  ),
                );
            }
            if (!keeps(scProbe[0], scProbe[1])) {
              const probe: Readonly<AutoMovieVector2Tuple> = [scProbe[0], scProbe[1]];
              const points: Readonly<AutoMovieVector2Tuple>[] = coverSnapshot(triangle);
              return refusePartition(
                `native ear left the kept source partition; triangle ${JSON.stringify({ vertices: triangle.vertices, lifts: triangle.lifts, cover: points, probe })}`,
                probe,
              );
            }
            list.push(triangle);
          }
        }
        return { success: true, value: list };
      }
      return profiler === undefined
        ? runTriangulate()
        : profiler.measure("mesh.triangulate", family, "face", runTriangulate);
    })();
  if (!triangulated.success) return triangulated;
  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = triangulated.value;
  const inserted: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =
    profiler === undefined
      ? insertSolidMeshPoints(
          vertices,
          split,
          triangles,
          keeps,
          period,
          indexed,
        )
      : profiler.measure(
          "mesh.insert",
          family,
          "face",
          (): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =>
            insertSolidMeshPoints(
              vertices,
              split,
              triangles,
              keeps,
              period,
              indexed,
            ),
        );
  if (!inserted.success) return solidMeshPlanRefused(inserted);
  const legalized: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =
    profiler === undefined
      ? legalizeSolidMesh(
          vertices,
          split,
          inserted.value,
          period,
          indexed,
          occupied,
          scale,
          local,
        )
      : profiler.measure(
          "mesh.legalize",
          family,
          "face",
          (): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =>
            legalizeSolidMesh(
              vertices,
              split,
              inserted.value,
              period,
              indexed,
              occupied,
              scale,
              local,
            ),
        );
  if (!legalized.success) return solidMeshPlanRefused(legalized);
  const legal: IAutoMovieSolidMeshPlan.ITriangle[] = legalized.value;

  // Membership is read once per constraint-bounded region (regionSolidMesh): every triangle with a represented strict centroid
  // is sampled and must be kept, and a triangle too thin for one, which an exact split may make, takes its region's sampled reading.
  function runRegionCheck(): IAutoMovieSolidMeshPlan.IResult {
    const regions: readonly number[] = regionSolidMesh(legal, split);
    const sampled: Uint8Array = new Uint8Array(legal.length);
    for (let index: number = 0; index < legal.length; ++index) {
      const triangle: IAutoMovieSolidMeshPlan.ITriangle = legal[index]!;
      if (!strictCentroid(triangle)) continue;
      if (!keeps(scProbe[0], scProbe[1])) {
        const probe: Readonly<AutoMovieVector2Tuple> = [scProbe[0], scProbe[1]];
        const cover: Readonly<AutoMovieVector2Tuple>[] = coverSnapshot(
          triangle,
        );
        return refusePartition(
          `inserted triangle left the kept source partition; triangle ${JSON.stringify({ vertices: triangle.vertices, lifts: triangle.lifts, cover, probe })}`,
          probe,
        );
      }
      sampled[regions[index]!] = 1;
    }
    let unread: number = -1;
    for (let index: number = 0; index < regions.length; ++index) {
      if (sampled[regions[index]!] === 0) {
        unread = index;
        break;
      }
    }
    if (unread >= 0) {
      const cover: Readonly<AutoMovieVector2Tuple>[] = coverSnapshot(
        legal[unread]!,
      );
      return solidMeshPlanRefused(
        `inserted grid triangle: visibility triangle has no represented strict centroid, nor any triangle of its constraint-bounded region; original vertices ${legal[unread]!.vertices.join("/")}; cover ${JSON.stringify(cover)}`,
      );
    }
    return { success: true, value: { triangles: legal, constraints: split } };
  }
  return profiler === undefined
    ? runRegionCheck()
    : profiler.measure("mesh.region", family, "face", runRegionCheck);

  function refusePartition(
    reason: string,
    probe: Readonly<AutoMovieVector2Tuple>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieSolidMeshPlan.IError> {
    return {
      success: false,
      value: null,
      errors: [{
        domain: "geometry",
        kind: "mesh",
        severity: "error",
        type: "partition",
        path: "$input.keeps",
        value: probe,
        expected: "Every resulting triangle is inside the kept partition.",
        reason,
        fix: "Align the authored constraints with the boundary selected by the keep predicate.",
        probe: { u: probe[0], v: probe[1] },
      }],
    };
  }
}
