import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieResult,
  IAutoMovieGridSolidMeshGrid,
  IAutoMovieOpenSolidMeshResult,
  IAutoMovieSolidMesh,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineConstruction } from "../../geometry/AutoMovieEngineConstruction";
import { solidMeshIncidence } from "./solidMeshIncidence";
import { solidMeshMembership } from "./solidMeshMembership";
import { solidMeshPlanTriangulate } from "./solidMeshPlanTriangulate";
import { solidMeshRefuse } from "./solidMeshRefuse";
import { solidMeshWriteEmit } from "./solidMeshWriteEmit";
import { solidMeshWriteOwner } from "./solidMeshWriteOwner";
import { solidMeshWriteVertex } from "./solidMeshWriteVertex";

export function solidMeshFace(
  mesh: IAutoMovieSolidMesh.IMesh,
  input: IAutoMovieSolidMesh.IFace,
): IAutoMovieSolidMesh.IOpen[] {
  const grid: IAutoMovieResult<IAutoMovieGridSolidMeshGrid | null, IAutoMovieGeometryError, null> =
    AutoMovieEngineConstruction.gridSolidMesh(mesh, input);
  if (!grid.success) return solidMeshRefuse(input, readGeometryFailureReason(grid));
  if (grid.value === null) return [];
  // Bound after the empty-face return, so the hoisted readers below see a
  // present grid.
  const prepared: IAutoMovieGridSolidMeshGrid = grid.value;
  const constraints: IAutoMovieSolidMeshConstraints.ISegment[] = [
    ...prepared.trim,
    ...prepared.domain,
    ...prepared.boundary,
  ];
  const active: Map<number, readonly [number, number]> = new Map();
  for (const edge of constraints) {
    active.set(edge.a, prepared.chart.get(edge.a)!);
    active.set(edge.b, prepared.chart.get(edge.b)!);
  }
  for (const id of prepared.interior) active.set(id, prepared.chart.get(id)!);
  const { occupied, directed }: IAutoMovieSolidMesh.ILedger = solidMeshIncidence(
    mesh,
  );
  const fresh: Set<string> = new Set();

  const planned: IAutoMovieSolidMeshPlan.IResult =
    solidMeshPlanTriangulate(
      active,
      constraints,
      (u: number, v: number): boolean => prepared.residual(u, v),
      input.surface.period,
      true,
      occupied,
      prepared.metric,
      prepared.local,
    );
  // A triangle that left the kept partition names the probe the predicate
  // refused, so the refusal reports the source membership there.
  if (!planned.success)
    return solidMeshRefuse(
      input,
      planned.errors.map((error) => error.type === "partition"
        ? `${error.reason}; membership ${solidMeshMembership(input, prepared.source, error.probe[0], error.probe[1])}`
        : error.reason,
      ).join("\n"),
    );
  const plan: IAutoMovieSolidMeshPlan.IPlan = planned.value;
  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [
    ...prepared.full,
    ...plan.triangles,
  ];
  const projected: Map<string, number> = new Map();
  const period: number | undefined = input.surface.period;
  for (const triangle of triangles) {
    if (period !== undefined) {
      const phases: number[] = triangle.vertices.map(
        (id: number, k: number): number =>
          prepared.chart.get(id)![1] + triangle.lifts[k]! * period,
      );
      if (Math.max(...phases) - Math.min(...phases) >= period / 2)
        return solidMeshRefuse(
          input,
          "indexed triangle has no unique sub-half-period cover",
        );
    }
    for (let k: number = 0; k < 3; k++) {
      const next: number = (k + 1) % 3;
      const a: number = triangle.vertices[k]!;
      const b: number = triangle.vertices[next]!;
      const pair: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
      const turn: number =
        (triangle.lifts[next]! - triangle.lifts[k]!) * (a < b ? 1 : -1);
      const known: number | undefined = projected.get(pair);
      if (known !== undefined && known !== turn)
        return solidMeshRefuse(
          input,
          "distinct cover edges project onto one straight global mesh edge",
        );
      projected.set(pair, turn);
    }
  }
  const opening: IAutoMovieResult<IAutoMovieOpenSolidMeshResult, IAutoMovieGeometryError, null> =
    AutoMovieEngineConstruction.openSolidMesh(
      prepared.chart,
      triangles,
      plan.constraints,
      prepared.trim.length,
      prepared.domain.length,
      input.stations[0]!,
      input.stations[input.stations.length - 1]!,
      input.surface.period,
    );
  if (!opening.success) return solidMeshRefuse(input, readGeometryFailureReason(opening));
  const opened: IAutoMovieOpenSolidMeshResult = opening.value;
  if (opened.partial) {
    if (input.onFailure === undefined)
      throw new Error(
        `${input.surface.name}: partial periodic endpoint boundary cannot be capped or bridged`,
      );
    input.onFailure(
      "partial periodic endpoint boundary cannot be capped or bridged; admitted face remains partial",
    );
  }

  // Stage every mapping and tuple before the first mutation of public buffers.
  const ids: Map<number, number> = new Map();
  const added: number[] = [];
  /** Map a prepared vertex id to its final index, assigning new ones. */
  function resolve(id: number): number {
    if (id < prepared.base) return id;
    const previous: number | undefined = ids.get(id);
    if (previous !== undefined) return previous;
    const assigned: number = prepared.base + added.length;
    ids.set(id, assigned);
    added.push(id);
    return assigned;
  }
  const indices: [number, number, number][] = triangles.map(
    (triangle: IAutoMovieSolidMeshPlan.ITriangle): [number, number, number] => [
      resolve(triangle.vertices[0]),
      resolve(triangle.vertices[1]),
      resolve(triangle.vertices[2]),
    ],
  );

  // Publish one index order independently of commuting ear removals. Only fresh
  // global index triples rotate; native covers, vertex insertion and geometry stay fixed.
  for (const triangle of indices) {
    const [a, b, c]: [number, number, number] = triangle;
    if (b < a && b < c) {
      triangle[0] = b;
      triangle[1] = c;
      triangle[2] = a;
    } else if (c < a && c < b) {
      triangle[0] = c;
      triangle[1] = a;
      triangle[2] = b;
    }
  }
  indices.sort(
    (a: [number, number, number], b: [number, number, number]): number =>
      a[0] - b[0] || a[1] - b[1] || a[2] - b[2],
  );
  const open: IAutoMovieSolidMesh.IOpen[] = opened.cycles.map(
    (cycle: IAutoMovieSolidMesh.IOpen): IAutoMovieSolidMesh.IOpen => ({
      ...cycle,
      vertices: cycle.vertices.map(resolve),
    }),
  );
  const positive: boolean =
    input.surface.orientation * (input.inverted === true ? -1 : 1) > 0;
  for (const triangle of indices)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = triangle[corner]!;
      const b: number = triangle[(corner + 1) % 3]!;
      const key: string = positive ? `${a}/${b}` : `${b}/${a}`;
      if ((directed.get(key) ?? 0) !== 0 || fresh.has(key))
        return solidMeshRefuse(
          input,
          "published global edge already has this directed incidence",
        );
      fresh.add(key);
    }
  for (const id of added)
    if (!prepared.samples.has(id))
      return solidMeshRefuse(input, "planned vertex has no prepared source point");
  if (indices.length === 0 && open.length === 0) return [];

  const owner: number = solidMeshWriteOwner(mesh, input.surface);
  for (const id of added) {
    const sample: NonNullable<ReturnType<typeof prepared.samples.get>> =
      prepared.samples.get(id)!;
    solidMeshWriteVertex(
      mesh,
      sample.point,
      owner,
      sample.chart[0],
      sample.chart[1],
    );
  }
  solidMeshWriteEmit(
    mesh,
    indices,
    input.surface.orientation * (input.inverted === true ? -1 : 1),
    true,
  );
  return open;
}
