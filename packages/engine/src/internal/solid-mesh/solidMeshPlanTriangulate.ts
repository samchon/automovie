import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { AutoMovieEngineConstruction } from "../../geometry/AutoMovieEngineConstruction";
import { regionSolidMesh } from "../solid-construction/regionSolidMesh";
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
  local?: (
    ids: readonly number[],
    charts: readonly [number, number][],
  ) => [number, number],
): IAutoMovieSolidMeshPlan.IResult {
  const splitResult: IAutoMovieResult<
    IAutoMovieSolidMeshConstraints.IEdge[]
  > = solidMeshConstraintsSplit(vertices, constraints, period);
  if (!splitResult.success) return solidMeshPlanRefused(splitResult.reason);
  const split: IAutoMovieSolidMeshConstraints.IEdge[] = splitResult.value;
  const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [...split];
  if (vertices.size === 0)
    return { success: true, value: { triangles: [], constraints: split } };

  const initial: IAutoMovieResult<ISolidMeshPlanComponent[]> = solidMeshPlanComponents(
    vertices,
    edges,
    keeps,
    period,
  );
  if (!initial.success) return solidMeshPlanRefused(initial.reason);
  let boundaries: ISolidMeshPlanComponent[] = initial.value;
  while (
    boundaries.some(
      (component: ISolidMeshPlanComponent): boolean => !component.outer,
    )
  ) {
    const selected: number = boundaries.findIndex(
      (component: ISolidMeshPlanComponent): boolean => !component.outer,
    );
    const joined: IAutoMovieResult<IAutoMovieSolidMeshConstraints.ISegment> = solidMeshPlanBridge(
      vertices,
      edges,
      boundaries,
      selected,
      keeps,
      period,
      occupied,
      scale,
    );
    if (!joined.success) return solidMeshPlanRefused(joined.reason);
    edges.push(joined.value);
    const next: IAutoMovieResult<ISolidMeshPlanComponent[]> = solidMeshPlanComponents(
      vertices,
      edges,
      keeps,
      period,
    );
    if (!next.success) return solidMeshPlanRefused(next.reason);
    if (next.value.length >= boundaries.length)
      return solidMeshPlanRefused(
        "visibility bridge did not merge kept boundary components",
      );
    boundaries = next.value;
  }
  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [];
  for (const component of boundaries) {
    const made: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
      AutoMovieEngineConstruction.triangulateSolidBoundary(
        vertices,
        component.walk,
        period,
        indexed,
        occupied,
      );
    if (!made.success) return solidMeshPlanRefused(made.reason);
    for (const triangle of made.value) {
      const points: Readonly<AutoMovieVector2Tuple>[] = triangle.vertices.map(
        (id: number, index: number): Readonly<AutoMovieVector2Tuple> => [
          vertices.get(id)![0],
          vertices.get(id)![1] + triangle.lifts[index]! * (period ?? 0),
        ],
      );
      const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> =
        solidMeshPlanCentroid(points);
      if (!probed.success)
        return solidMeshPlanRefused(
          `boundary ear: ${probed.reason}; original vertices ${triangle.vertices.join("/")}; cover ${JSON.stringify(points)}`,
        );
      const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
      if (!keeps(probe[0], probe[1]))
        return {
          success: false,
          type: "partition",
          reason: `native ear left the kept source partition; triangle ${JSON.stringify({ vertices: triangle.vertices, lifts: triangle.lifts, cover: points, probe })}`,
          probe: [probe[0], probe[1]],
        };
      triangles.push(triangle);
    }
  }
  const inserted: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
    AutoMovieEngineConstruction.insertSolidMeshPoints(
      vertices,
      split,
      triangles,
      keeps,
      period,
      indexed,
    );
  if (!inserted.success) return solidMeshPlanRefused(inserted.reason);
  const legalized: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
    AutoMovieEngineConstruction.legalizeSolidMesh(
      vertices,
      split,
      inserted.value,
      period,
      indexed,
      occupied,
      scale,
      local,
    );
  if (!legalized.success) return solidMeshPlanRefused(legalized.reason);
  const legal: IAutoMovieSolidMeshPlan.ITriangle[] = legalized.value;

  // Membership is read once per constraint-bounded region (regionSolidMesh): every triangle with a represented strict centroid
  // is sampled and must be kept, and a triangle too thin for one, which an exact split may make, takes its region's sampled reading.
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
    const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> =
      solidMeshPlanCentroid(covers[index]!);
    if (!probed.success) continue;
    const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
    if (!keeps(probe[0], probe[1]))
      return {
        success: false,
        type: "partition",
        reason: `inserted triangle left the kept source partition; triangle ${JSON.stringify({ vertices: legal[index]!.vertices, lifts: legal[index]!.lifts, cover: covers[index], probe })}`,
        probe: [probe[0], probe[1]],
      };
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
