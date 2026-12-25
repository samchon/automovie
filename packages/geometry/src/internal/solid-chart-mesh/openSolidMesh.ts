import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidMeshIncidence } from "../../geometry/solid/AutoMovieGeometrySolidMeshIncidence";
import type { IAutoMovieOpenSolidMeshResult } from "../../geometry/solid/IAutoMovieOpenSolidMeshResult";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { prepareSolidMeshTurnKey } from "../solid-mesh/prepareSolidMeshTurnKey";
import type { IOpenSolidMeshEdge } from "./IOpenSolidMeshEdge";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function openSolidMesh(
  chart: ReadonlyMap<number, readonly [number, number]>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  constraints: readonly IAutoMovieSolidMeshConstraints.IEdge[],
  trimCount: number,
  domainCount: number,
  first: number,
  last: number,
  period?: number,
  facePath?: string,
): IAutoMovieResult<IAutoMovieOpenSolidMeshResult, IAutoMovieGeometryError, null> {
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
  const edgeKey: (a: number, b: number, turn: number) => number | string =
    prepareSolidMeshTurnKey(maxId + 1);
  const provenance: Map<number | string, IAutoMovieSolidMeshConstraints.IEdge> =
    new Map();
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.IEdge = constraints[i]!;
    provenance.set(edgeKey(edge.a, edge.b, edge.turn), edge);
  }
  // A public native plan can contain different turns between two ids.
  // For publication the projected pair itself must determine the turn.
  const bound: number = maxId + 1;
  const packed: boolean = bound * bound <= Number.MAX_SAFE_INTEGER;
  // Signed (corner ordinal + 1) retains the first occurrence for cover
  // validation even after pairing. Negative means both sides are occupied.
  const pairs: Map<number | string, number> = new Map();
  let invalid: boolean = false;
  for (let ti: number = 0; ti < triangles.length; ++ti) {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[ti]!;
    const { vertices, lifts } = triangle;
    if (facePath !== undefined && period !== undefined) {
      const x: number = chart.get(vertices[0])![1] + lifts[0] * period;
      const y: number = chart.get(vertices[1])![1] + lifts[1] * period;
      const z: number = chart.get(vertices[2])![1] + lifts[2] * period;
      if (Math.max(x, y, z) - Math.min(x, y, z) >= period / 2)
        return refuseGeometry("mesh", "indexed triangle has no unique sub-half-period cover",
          { path: facePath, value: triangle });
    }
    for (let k: number = 0; k < 3; ++k) {
      const next: number = (k + 1) % 3;
      const a: number = vertices[k]!;
      const b: number = vertices[next]!;
      const turn: number = lifts[next]! - lifts[k]!;
      const identity: number | string = facePath === undefined
        ? edgeKey(a, b, turn)
        : packed
          ? Math.min(a, b) * bound + Math.max(a, b)
          : `${Math.min(a, b)}/${Math.max(a, b)}`;
      const firstUse: number | undefined = pairs.get(identity);
      if (firstUse === undefined) {
        pairs.set(identity, 3 * ti + k + 1);
        continue;
      }
      const ordinal: number = Math.abs(firstUse) - 1;
      const prior: IAutoMovieSolidMeshPlan.ITriangle = triangles[Math.floor(
        ordinal / 3,
      )]!;
      const j: number = ordinal % 3;
      const after: number = (j + 1) % 3;
      const previous: number = prior.lifts[after]! - prior.lifts[j]!;
      if (
        facePath !== undefined &&
        previous !== (prior.vertices[j] === a ? turn : -turn)
      )
        return refuseGeometry("mesh", "distinct cover edges project onto one straight global mesh edge",
          { path: facePath, value: { a, b, turn: a < b ? turn : -turn } });
      // Finish checking covers before reporting incidence, as cover errors
      // precede this check in the face admission order.
      if (firstUse < 0 || prior.vertices[j] !== b || prior.vertices[after] !== a ||
        previous !== -turn || (facePath !== undefined && a === b))
        invalid = true;
      else pairs.set(identity, -firstUse);
    }
  }
  if (invalid)
    return refuseGeometry("mesh", "triangle edge has nonmanifold or equally directed incidence");
  const uses: Map<number | string, IOpenSolidMeshEdge> = new Map();
  for (const firstUse of pairs.values()) {
    if (firstUse < 0) continue;
    const ordinal: number = firstUse - 1;
    const { vertices, lifts } = triangles[Math.floor(ordinal / 3)]!;
    const k: number = ordinal % 3;
    const next: number = (k + 1) % 3;
    const a: number = vertices[k]!;
    const b: number = vertices[next]!;
    const turn: number = lifts[next]! - lifts[k]!;
    const identity: number | string = edgeKey(a, b, turn);
    const edge: IOpenSolidMeshEdge = { a, b, turn, domain: false };
    uses.set(identity, edge);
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
    AutoMovieGeometrySolidMeshIncidence.walks(chart, edges, period);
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
