
import { prepareSolidMeshTurnKey } from "../solid-mesh/prepareSolidMeshTurnKey";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";

/**
 * Label each triangle with its region: the triangles joined across sides that
 * are no source constraint.
 *
 * A planned face's residual membership is constant on each face of its
 * constraint arrangement, because the constraints are the partition's trim,
 * domain and retained-cell boundaries. The regions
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
): readonly number[] {
  const count: number = triangles.length;
  if (count === 0) return [];
  let maxId: number = -1;
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    if (edge.a > maxId) maxId = edge.a;
    if (edge.b > maxId) maxId = edge.b;
  }
  for (let i: number = 0; i < count; ++i) {
    const verts: readonly [number, number, number] = triangles[i]!.vertices;
    if (verts[0] > maxId) maxId = verts[0];
    if (verts[1] > maxId) maxId = verts[1];
    if (verts[2] > maxId) maxId = verts[2];
  }
  const edgeKey: (a: number, b: number, turn: number) => number | string =
    prepareSolidMeshTurnKey(maxId + 1);
  const fixed: Set<number | string> = new Set();
  for (let i: number = 0; i < constraints.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = constraints[i]!;
    fixed.add(edgeKey(edge.a, edge.b, edge.turn));
  }
  const parent: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i) parent[i] = i;
  function findRoot(x: number): number {
    let root: number = x;
    while (parent[root] !== root) root = parent[root]!;
    let cur: number = x;
    while (parent[cur] !== root) {
      const next: number = parent[cur]!;
      parent[cur] = root;
      cur = next;
    }
    return root;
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
      const ra: number = findRoot(index);
      const rb: number = findRoot(other);
      if (ra < rb) parent[rb] = ra;
      else if (rb < ra) parent[ra] = rb;
    }
  }
  const labels: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) labels[i] = findRoot(i);
  return labels;
}
