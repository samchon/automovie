import type {
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { AutoMovieCoreSolidMeshConstraints } from "../../geometry/solid/AutoMovieCoreSolidMeshConstraints";

/**
 * Label each triangle with its region: the triangles joined across sides that
 * are no source constraint.
 *
 * A planned face's residual membership is constant on each face of its
 * constraint arrangement, because the constraints are the partition's trim,
 * domain and retained-cell boundaries (`AutoMovieCoreSolidMeshPlan`). The regions
 * are therefore found from topology, the way Shewchuk's Triangle spreads a hole
 * or a regional attribute from a seed triangle across every edge that is not a
 * segment (Shewchuk 1996, Triangle: Engineering a 2D Quality Mesh Generator and
 * Delaunay Triangulator, Applied Computational Geometry, LNCS 1148), so a
 * triangle too thin to hold a representable interior point takes its membership
 * from the region it lies in.
 *
 * Two sides join when they have one edge identity, the original endpoint IDs
 * with their relative cover turn, the identity the insertion and legalization
 * owners read; a side whose identity is a constraint never joins. Each label is
 * the least triangle index of its region, so labels do not depend on the order
 * sides are visited.
 * Parameter triangles: Positive triangle occurrences of one face, each corner's
 * lift relative to its first.
 * Parameter constraints: Subdivided source constraints, which bound the regions.
 * Returns: For each triangle index, the least triangle index of its region.
 */
export function regionSolidMesh(
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
): number[] {
  const MAX_PACKED_TURN_BOUND: number = 54_794_158;
  let maxId: number = -1;
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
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
  const fixed: Set<number | string> = new Set();
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    fixed.add(edgeKey(edge.a, edge.b, edge.turn));
  }
  const count: number = triangles.length;
  const parent: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i) parent[i] = i;

  /**
   * The region's least index, halving the path on the way.
   */
  function find(index: number): number {
    let at: number = index;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]!]!;
      at = parent[at]!;
    }
    return at;
  }
  const first: Map<number | string, number> = new Map();
  for (let index: number = 0; index < count; ++index) {
    const triangle: IAutoMovieSolidMeshPlan.ITriangle = triangles[index]!;
    const v0: number = triangle.vertices[0];
    const v1: number = triangle.vertices[1];
    const v2: number = triangle.vertices[2];
    const l0: number = triangle.lifts[0];
    const l1: number = triangle.lifts[1];
    const l2: number = triangle.lifts[2];
    for (let corner: number = 0; corner < 3; ++corner) {
      const va: number = corner === 0 ? v0 : corner === 1 ? v1 : v2;
      const vb: number = corner === 0 ? v1 : corner === 1 ? v2 : v0;
      const turn: number =
        corner === 0 ? l1 - l0 : corner === 1 ? l2 - l1 : l0 - l2;
      const name: number | string = edgeKey(va, vb, turn);
      if (fixed.has(name)) continue;
      const other: number | undefined = first.get(name);
      if (other === undefined) {
        first.set(name, index);
        continue;
      }
      const a: number = find(index);
      const b: number = find(other);
      if (a < b) parent[b] = a;
      else parent[a] = b;
    }
  }
  const out: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) out[i] = find(i);
  return out;
}
