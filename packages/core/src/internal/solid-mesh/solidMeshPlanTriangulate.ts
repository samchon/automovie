import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { mapGeometryFailureReason } from "../geometry-result/mapGeometryFailureReason";
import { insertSolidMeshPoints } from "../solid-chart-mesh/insertSolidMeshPoints";
import { legalizeSolidMesh } from "../solid-chart-mesh/legalizeSolidMesh";
import { triangulateSolidBoundary } from "../solid-chart-mesh/triangulateSolidBoundary";
import { regionSolidMesh } from "../solid-construction/regionSolidMesh";
import type { IRealizationProfiler } from "../solid-construction/IRealizationProfiler";
import type { ISolidMeshPlanComponent } from "./ISolidMeshPlanComponent";
import { solidMeshConstraintsSplit } from "./solidMeshConstraintsSplit";
import { solidMeshPlanBridge } from "./solidMeshPlanBridge";
import { solidMeshPlanCentroid } from "./solidMeshPlanCentroid";
import { solidMeshPlanComponents } from "./solidMeshPlanComponents";
import { solidMeshPlanRefused } from "./solidMeshPlanRefused";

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

  const bridged: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> =
    ((): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> => {
      function runComponents(): IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieSolidMeshPlan.IError, null> {
        const initial: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> = solidMeshPlanComponents(
          vertices,
          edges,
          keeps,
          period,
        );
        if (!initial.success) return solidMeshPlanRefused(initial);
        let current: ISolidMeshPlanComponent[] = initial.value;
        while (
          current.some(
            (component: ISolidMeshPlanComponent): boolean => !component.outer,
          )
        ) {
          const selected: number = current.findIndex(
            (component: ISolidMeshPlanComponent): boolean => !component.outer,
          );
          const joined: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment, IAutoMovieGeometryError, null> = solidMeshPlanBridge(
            vertices,
            edges,
            current,
            selected,
            keeps,
            period,
            occupied,
            scale,
          );
          if (!joined.success) return solidMeshPlanRefused(joined);
          edges.push(joined.value);
          const next: IAutoMovieResult<ISolidMeshPlanComponent[], IAutoMovieGeometryError, null> = solidMeshPlanComponents(
            vertices,
            edges,
            keeps,
            period,
          );
          if (!next.success) return solidMeshPlanRefused(next);
          if (next.value.length >= current.length)
            return solidMeshPlanRefused(
              "visibility bridge did not merge kept boundary components",
            );
          current = next.value;
        }
        return { success: true, value: current };
      }
      return profiler === undefined
        ? runComponents()
        : profiler.measure("mesh.components", family, "face", runComponents);
    })();
  if (!bridged.success) return bridged;
  const boundaries: ISolidMeshPlanComponent[] = bridged.value;
  const triangulated: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieSolidMeshPlan.IError, null> =
    ((): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieSolidMeshPlan.IError, null> => {
      function runTriangulate(): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieSolidMeshPlan.IError, null> {
        const list: IAutoMovieSolidMeshPlan.ITriangle[] = [];
        for (const component of boundaries) {
          const made: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =
            triangulateSolidBoundary(
              vertices,
              component.walk,
              period,
              indexed,
              occupied,
            );
          if (!made.success) return solidMeshPlanRefused(made);
          for (const triangle of made.value) {
            const points: Readonly<AutoMovieVector2Tuple>[] = triangle.vertices.map(
              (id: number, index: number): Readonly<AutoMovieVector2Tuple> => [
                vertices.get(id)![0],
                vertices.get(id)![1] + triangle.lifts[index]! * (period ?? 0),
              ],
            );
            const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null> =
              solidMeshPlanCentroid(points);
            if (!probed.success)
              return solidMeshPlanRefused(
                mapGeometryFailureReason(probed, (reason) =>
                  `boundary ear: ${reason}; original vertices ${triangle.vertices.join("/")}; cover ${JSON.stringify(points)}`,
                ),
              );
            const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
            if (!keeps(probe[0], probe[1]))
              return refusePartition(
                `native ear left the kept source partition; triangle ${JSON.stringify({ vertices: triangle.vertices, lifts: triangle.lifts, cover: points, probe })}`,
                probe,
              );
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
      ? insertSolidMeshPoints(vertices, split, triangles, keeps, period, indexed)
      : profiler.measure(
          "mesh.insert",
          family,
          "face",
          (): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[], IAutoMovieGeometryError, null> =>
            insertSolidMeshPoints(vertices, split, triangles, keeps, period, indexed),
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
    const regions: number[] = regionSolidMesh(legal, split);
    const covers: Readonly<AutoMovieVector2Tuple>[][] = legal.map(
      (
        triangle: IAutoMovieSolidMeshPlan.ITriangle,
      ): Readonly<AutoMovieVector2Tuple>[] =>
        triangle.vertices.map(
          (id: number, k: number): Readonly<AutoMovieVector2Tuple> => [
            vertices.get(id)![0],
            vertices.get(id)![1] + triangle.lifts[k]! * (period ?? 0),
          ],
        ),
    );
    const sampled: Set<number> = new Set();
    for (let index: number = 0; index < legal.length; index++) {
      const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null> =
        solidMeshPlanCentroid(covers[index]!);
      if (!probed.success) continue;
      const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
      if (!keeps(probe[0], probe[1]))
        return refusePartition(
          `inserted triangle left the kept source partition; triangle ${JSON.stringify({ vertices: legal[index]!.vertices, lifts: legal[index]!.lifts, cover: covers[index], probe })}`,
          probe,
        );
      sampled.add(regions[index]!);
    }
    const unread: number = regions.findIndex(
      (region: number): boolean => !sampled.has(region),
    );
    if (unread >= 0)
      return solidMeshPlanRefused(
        `inserted grid triangle: visibility triangle has no represented strict centroid, nor any triangle of its constraint-bounded region; original vertices ${legal[unread]!.vertices.join("/")}; cover ${JSON.stringify(covers[unread])}`,
      );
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
