import type {
  IAutoMovieGeometryError,
  IAutoMovieOpenSolidMeshResult,
  IAutoMovieResult,
  IAutoMovieSolidMesh,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { AutoMovieCoreSolidMeshConstraints } from "../../geometry/solid/AutoMovieCoreSolidMeshConstraints";
import { AutoMovieCoreSolidMeshIncidence } from "../../geometry/solid/AutoMovieCoreSolidMeshIncidence";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IOpenSolidMeshEdge } from "./IOpenSolidMeshEdge";

export function openSolidMesh(
  chart: ReadonlyMap<number, readonly [number, number]>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  constraints: readonly IAutoMovieSolidMeshConstraints.IEdge[],
  trimCount: number,
  domainCount: number,
  first: number,
  last: number,
  period?: number,
): IAutoMovieResult<IAutoMovieOpenSolidMeshResult, IAutoMovieGeometryError, null> {
  const MAX_PACKED_TURN_BOUND: number = 54_794_158;
  let maxId: number = -1;
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.IEdge = constraints[i]!;
    if (edge.a > maxId) maxId = edge.a;
    if (edge.b > maxId) maxId = edge.b;
  }
  for (let i: number = 0; i < triangles.length; ++i) {
    const verts: readonly [number, number, number] = triangles[i]!.vertices;
    if (verts[0] > maxId) maxId = verts[0];
    if (verts[1] > maxId) maxId = verts[1];
    if (verts[2] > maxId) maxId = verts[2];
  }
  const bound: number = maxId + 1;
  const packable: boolean =
    Number.isInteger(bound) && bound > 0 && bound <= MAX_PACKED_TURN_BOUND;
  function edgeKey(a: number, b: number, turn: number): number | string {
    const forward: boolean = a < b || (a === b && turn > 0);
    const lo: number = forward ? a : b;
    const hi: number = forward ? b : a;
    const signedTurn: number = forward ? turn : -turn;
    if (
      packable &&
      Number.isInteger(lo) &&
      Number.isInteger(hi) &&
      Number.isInteger(signedTurn) &&
      lo >= 0 &&
      hi < bound &&
      signedTurn >= -1 &&
      signedTurn <= 1
    )
      return (lo * bound + hi) * 3 + (signedTurn + 1);
    return AutoMovieCoreSolidMeshConstraints.turnKey(a, b, turn);
  }
  const provenance: Map<number | string, IAutoMovieSolidMeshConstraints.IEdge> =
    new Map();
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.IEdge = constraints[i]!;
    provenance.set(edgeKey(edge.a, edge.b, edge.turn), edge);
  }
  const uses: Map<number | string, IOpenSolidMeshEdge> = new Map();
  const counts: Map<number | string, number> = new Map();
  for (let ti: number = 0; ti < triangles.length; ++ti) {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[ti]!;
    const v0: number = triangle.vertices[0];
    const v1: number = triangle.vertices[1];
    const v2: number = triangle.vertices[2];
    const l0: number = triangle.lifts[0];
    const l1: number = triangle.lifts[1];
    const l2: number = triangle.lifts[2];
    for (let k: number = 0; k < 3; ++k) {
      const a: number = k === 0 ? v0 : k === 1 ? v1 : v2;
      const b: number = k === 0 ? v1 : k === 1 ? v2 : v0;
      const turn: number =
        k === 0 ? l1 - l0 : k === 1 ? l2 - l1 : l0 - l2;
      const identity: number | string = edgeKey(a, b, turn);
      const count: number = (counts.get(identity) ?? 0) + 1;
      counts.set(identity, count);
      const previous: IOpenSolidMeshEdge | undefined = uses.get(identity);
      if (
        count > 2 ||
        (previous !== undefined &&
          !(
            previous.a === b &&
            previous.b === a &&
            previous.turn === -turn
          ))
      )
        return refuseGeometry(
          "mesh",
          "triangle edge has nonmanifold or equally directed incidence",
        );
      if (previous === undefined)
        uses.set(identity, { a, b, turn, domain: false });
      else uses.delete(identity);
    }
  }
  for (const entry of uses) {
    const [identity, edge]: [number | string, IOpenSolidMeshEdge] = entry;
    const source: IAutoMovieSolidMeshConstraints.IEdge | undefined =
      provenance.get(identity);
    if (source === undefined)
      return refuseGeometry("mesh", "unpaired triangle edge has no source constraint");
    const trim: boolean = source.sources.some(
      (index: number): boolean => index < trimCount,
    );
    const domain: boolean = source.sources.some(
      (index: number): boolean =>
        index >= trimCount && index < trimCount + domainCount,
    );
    if (!trim && !domain)
      return refuseGeometry("mesh", "retained-grid boundary was not joined to its residual source");
    edge.domain = domain && !trim;
  }
  const edges: IOpenSolidMeshEdge[] = [...uses.values()];
  const walks: IAutoMovieResult<IAutoMovieSolidMeshIncidence.IWalk[], IAutoMovieGeometryError, null> =
    AutoMovieCoreSolidMeshIncidence.walks(chart, edges, period);
  if (!walks.success) return walks;
  const claimed: Set<number | string> = new Set();
  const cycles: IAutoMovieSolidMesh.IOpen[] = [];
  let partial: boolean = false;
  for (const walk of walks.value) {
    const boundary: IOpenSolidMeshEdge[] = walk.vertices.map(
      (id: number, k: number): IOpenSolidMeshEdge => ({
        a: id,
        b: walk.vertices[(k + 1) % walk.vertices.length]!,
        turn: (walk.lifts[k + 1] ?? walk.winding) - walk.lifts[k]!,
        domain: false,
      }),
    );
    const selected: boolean[] = boundary.map((
      edge: IOpenSolidMeshEdge,
    ): boolean => {
      const actual: IOpenSolidMeshEdge | undefined = uses.get(
        edgeKey(edge.a, edge.b, edge.turn),
      );
      return (
        actual !== undefined &&
        actual.a === edge.a &&
        actual.b === edge.b &&
        actual.turn === edge.turn
      );
    });
    if (!selected.some((value: boolean): boolean => value)) continue;
    if (!selected.every((value: boolean): boolean => value))
      return refuseGeometry("mesh", "exposed boundary has incompatible directed incidences");
    for (const edge of boundary)
      claimed.add(edgeKey(edge.a, edge.b, edge.turn));
    if (
      !boundary.some(
        (edge: IOpenSolidMeshEdge): boolean =>
          uses.get(edgeKey(edge.a, edge.b, edge.turn))!.domain,
      )
    )
      continue;
    const points: [number, number][] = [];
    for (let k: number = 0; k < walk.vertices.length; k++) {
      const point: readonly [number, number] | undefined = chart.get(
        walk.vertices[k]!,
      );
      if (point === undefined)
        return refuseGeometry("mesh", "open boundary has no native face occurrence");
      const phase: number = point[1] + walk.lifts[k]! * (period ?? 0);
      points.push([point[0], phase]);
    }
    const end: "bottom" | "top" | null =
      period === undefined
        ? null
        : points.every((point: [number, number]): boolean => point[0] === first)
          ? "bottom"
          : points.every(
            (point: [number, number]): boolean => point[0] === last,
          )
            ? "top"
            : null;
    if (
      period !== undefined &&
      (end === null || Math.abs(walk.winding) !== 1)
    ) {
      partial = true;
      continue;
    }
    cycles.push({
      vertices: [...walk.vertices],
      chart: points,
      winding: walk.winding,
      end,
    });
  }
  if (
    edges.some(
      (edge: IOpenSolidMeshEdge): boolean =>
        !claimed.has(edgeKey(edge.a, edge.b, edge.turn)),
    )
  )
    return refuseGeometry("mesh", "exposed domain boundary was not claimed by one positive native walk");
  return { success: true, value: { cycles, partial } };
}
