import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidMeshConstraints } from "../../geometry/solid/AutoMovieGeometrySolidMeshConstraints";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { prepareSolidMeshTurnKey } from "../solid-mesh/prepareSolidMeshTurnKey";
import type { ILegalizeSolidMeshFlip } from "./ILegalizeSolidMeshFlip";
import type { ILegalizeSolidMeshSide } from "./ILegalizeSolidMeshSide";
import { legalizeSolidMeshFlip } from "./legalizeSolidMeshFlip";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function legalizeSolidMesh(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  period: number | undefined,
  indexed: boolean,
  occupied: ReadonlySet<string> | undefined,
  scale: number,
  local?: IAutoMovieSolidMeshPlan.LocalMetric,
): IAutoMovieResult<
  IAutoMovieSolidMeshPlan.ITriangle[],
  IAutoMovieGeometryError,
  null
> {
  if (scale <= 0)
    return refuseGeometry("mesh", "legalization metric scale must be positive");
  if (period !== undefined && period <= 0)
    return refuseGeometry("mesh", "legalization needs a positive period");
  const result: IAutoMovieSolidMeshPlan.ITriangle[] = triangles.map(
    (
      triangle: IAutoMovieSolidMeshPlan.ITriangle,
    ): IAutoMovieSolidMeshPlan.ITriangle => ({
      vertices: [
        triangle.vertices[0],
        triangle.vertices[1],
        triangle.vertices[2],
      ],
      lifts: [triangle.lifts[0], triangle.lifts[1], triangle.lifts[2]],
    }),
  );

  // Compute safe integer key packing bound over all referenced vertex ids.
  let maxId: number = -1;
  for (let i: number = 0; i < constraints.length; ++i) {
    const seg: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    if (seg.a > maxId) maxId = seg.a;
    if (seg.b > maxId) maxId = seg.b;
  }
  const distinctVertices: Set<number> = new Set();
  for (let i: number = 0; i < result.length; ++i) {
    const verts: IAutoMovieSolidMeshPlan.ITriangle["vertices"] =
      result[i]!.vertices;
    for (let c: number = 0; c < 3; ++c) {
      const id: number = verts[c]!;
      distinctVertices.add(id);
      if (id > maxId) maxId = id;
    }
  }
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
  const cpScratch: AutoMovieVector2Tuple = [0, 0];
  const cqScratch: AutoMovieVector2Tuple = [0, 0];
  const crScratch: AutoMovieVector2Tuple = [0, 0];
  const csScratch: AutoMovieVector2Tuple = [0, 0];
  const flipScratch = {
    P: [0, 0] as AutoMovieVector2Tuple,
    Q: [0, 0] as AutoMovieVector2Tuple,
    R: [0, 0] as AutoMovieVector2Tuple,
    S: [0, 0] as AutoMovieVector2Tuple,
    cp: cpScratch,
    cq: cqScratch,
    cr: crScratch,
    cs: csScratch,
    ids: [0, 0, 0, 0] as [number, number, number, number],
    charts: [cpScratch, cqScratch, crScratch, csScratch] as const,
    triA: [cpScratch, csScratch, crScratch] as const,
    triB: [csScratch, cqScratch, crScratch] as const,
  };

  const MAX_PACKED_PAIR_BOUND: number = 94_906_265;
  const bound: number = maxId + 1;
  const packPairSafe: boolean =
    Number.isInteger(bound) && bound > 0 && bound <= MAX_PACKED_PAIR_BOUND;
  const turnKey: (a: number, b: number, turn: number) => number | string =
    prepareSolidMeshTurnKey(bound);

  function triangleEdgeKey(
    triangle: IAutoMovieSolidMeshPlan.ITriangle,
    corner: number,
  ): number | string {
    const next: number = corner === 2 ? 0 : corner + 1;
    return turnKey(
      triangle.vertices[corner]!,
      triangle.vertices[next]!,
      triangle.lifts[next]! - triangle.lifts[corner]!,
    );
  }

  function pairKey(a: number, b: number): number | string {
    const lo: number = a < b ? a : b;
    const hi: number = a < b ? b : a;
    if (
      packPairSafe &&
      Number.isInteger(lo) &&
      Number.isInteger(hi) &&
      lo >= 0 &&
      hi < bound
    )
      return lo * bound + hi;
    return `${lo}/${hi}`;
  }

  const fixed: Set<number | string> = new Set();
  const pairs: Map<number | string, number> = new Map();
  function count(a: number, b: number, change: number): void {
    const name: number | string = pairKey(a, b);
    pairs.set(name, (pairs.get(name) ?? 0) + change);
  }
  // Every distinct edge identity, constraint or triangle side, counts once against its vertex pair.
  for (let i: number = 0; i < constraints.length; ++i) {
    const segment: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    const name: number | string = turnKey(segment.a, segment.b, segment.turn);
    if (fixed.has(name)) continue;
    fixed.add(name);
    count(segment.a, segment.b, 1);
  }
  const sides: Map<number | string, ILegalizeSolidMeshSide[]> = new Map();
  function attach(
    triangle: number,
  ): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
    const t: IAutoMovieSolidMeshPlan.ITriangle = result[triangle]!;
    for (let corner: number = 0; corner < 3; corner++) {
      const name: number | string = triangleEdgeKey(t, corner);
      let owners: ILegalizeSolidMeshSide[] | undefined = sides.get(name);
      if (owners === undefined) {
        owners = [];
        sides.set(name, owners);
        if (!fixed.has(name)) {
          const next: number = corner === 2 ? 0 : corner + 1;
          count(t.vertices[corner]!, t.vertices[next]!, 1);
        }
      }
      owners.push({ triangle, corner });
      if (owners.length > 2)
        return refuseGeometry(
          "mesh",
          "legalization needs manifold diagonal incidence",
        );
    }
    return { success: true, value: null };
  }
  function detach(triangle: number): void {
    const t: IAutoMovieSolidMeshPlan.ITriangle = result[triangle]!;
    for (let corner: number = 0; corner < 3; corner++) {
      const name: number | string = triangleEdgeKey(t, corner);
      const owners: ILegalizeSolidMeshSide[] | undefined = sides.get(name);
      if (owners === undefined) continue;
      if (owners.length === 2) {
        if (owners[1]!.triangle === triangle) owners.pop();
        if (owners.length > 0 && owners[0]!.triangle === triangle) {
          if (owners.length === 2) owners[0] = owners[1]!;
          owners.pop();
        }
      } else if (owners.length === 1 && owners[0]!.triangle === triangle) {
        owners.pop();
      }
      if (owners.length === 0) {
        sides.delete(name);
        if (!fixed.has(name)) {
          const next: number = corner === 2 ? 0 : corner + 1;
          count(t.vertices[corner]!, t.vertices[next]!, -1);
        }
      }
    }
  }
  for (let triangle: number = 0; triangle < result.length; triangle++) {
    const attached: IAutoMovieResult<null, IAutoMovieGeometryError, null> =
      attach(triangle);
    if (!attached.success) return attached;
  }

  const queue: (number | string)[] = [];
  const queued: Set<number | string> = new Set();
  function enqueue(name: number | string): void {
    if (fixed.has(name) || queued.has(name)) return;
    queued.add(name);
    queue.push(name);
  }
  for (let triangle: number = 0; triangle < result.length; triangle++) {
    const t: IAutoMovieSolidMeshPlan.ITriangle = result[triangle]!;
    for (let corner: number = 0; corner < 3; corner++)
      enqueue(triangleEdgeKey(t, corner));
  }
  const distinct: number = distinctVertices.size;
  const limit: number = (distinct * (distinct - 1)) / 2;
  const hasOccupied: boolean = occupied !== undefined && occupied.size > 0;
  let flips: number = 0;
  for (let cursor: number = 0; cursor < queue.length; cursor++) {
    const name: number | string = queue[cursor]!;
    queued.delete(name);
    const owners: ILegalizeSolidMeshSide[] | undefined = sides.get(name);
    if (owners === undefined || owners.length !== 2) continue;
    const made: ILegalizeSolidMeshFlip | null = legalizeSolidMeshFlip(
      vertices,
      result,
      owners[0]!,
      owners[1]!,
      period,
      indexed,
      scale,
      local,
      vertU,
      vertV,
      flipScratch,
    );
    if (made === null) continue;
    const apartA: number = made.first.vertices[1];
    const apartB: number = made.first.vertices[2];
    if (
      (pairs.get(pairKey(apartA, apartB)) ?? 0) !== 0 ||
      (hasOccupied &&
        occupied!.has(
          AutoMovieGeometrySolidMeshConstraints.pairKey(apartA, apartB),
        ))
    )
      continue;
    if (++flips > limit)
      return refuseGeometry(
        "mesh",
        `legalization exceeded Lawson's ${limit} flips for ${distinct} vertices; the incidence is inconsistent`,
      );
    const first: number = owners[0]!.triangle;
    const second: number = owners[1]!.triangle;
    detach(first);
    detach(second);
    result[first] = made.first;
    result[second] = made.second;
    const attachedFirst: IAutoMovieResult<null, IAutoMovieGeometryError, null> =
      attach(first);
    if (!attachedFirst.success) return attachedFirst;
    const attachedSecond: IAutoMovieResult<null, IAutoMovieGeometryError, null> =
      attach(second);
    if (!attachedSecond.success) return attachedSecond;
    const diagonalKey: number | string = triangleEdgeKey(made.first, 1);
    for (let corner: number = 0; corner < 3; corner++) {
      const sideA: number | string = triangleEdgeKey(made.first, corner);
      if (sideA !== diagonalKey) enqueue(sideA);
    }
    for (let corner: number = 0; corner < 3; corner++) {
      const sideB: number | string = triangleEdgeKey(made.second, corner);
      if (sideB !== diagonalKey) enqueue(sideB);
    }
  }
  return { success: true, value: result };
}
