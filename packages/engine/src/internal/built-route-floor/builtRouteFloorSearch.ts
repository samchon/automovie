import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { isBuiltRouteFloorSweepClear } from "./isBuiltRouteFloorSweepClear";
import type { IBinaryMinHeap } from "../priority-queue/IBinaryMinHeap";
import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";

/**
 * The shortest clear plan path between two clear points of one floor, or null
 * when the floor falls apart between them at its radius.
 *
 * A* over the floor's clearance visibility graph: its corner nodes plus the two
 * ends, an edge wherever the disc can slide straight between two nodes. The
 * search follows Godot Engine (MIT), `NavMeshQueries3D::
 * _query_task_build_path_corridor` in
 * modules/navigation_3d/3d/nav_mesh_queries_3d.cpp:319-512 at 7c97c2977: the
 * heap is ordered by distance travelled plus straight-line distance to the
 * destination, a node is relaxed only by a strictly shorter travel, and the
 * search stops when the destination leaves the heap. Godot's nodes are navmesh
 * polygons and its taut path comes from the funnel afterwards; here the nodes
 * are the bends of the taut path themselves, so no funnel is needed. Godot's
 * fallback to the reachable polygon nearest the destination (lines 400-505) is
 * not taken: an exhausted heap is null, and the caller refuses.
 *
 * Ties are broken by node index, which is plan-coordinate order for corners
 * and puts the two ends last, so equal routes resolve the same way however the
 * record is ordered. The straight-line heuristic is consistent, so every node
 * leaves the heap with its final distance. A floor's fixed visibility graph
 * is prepared for its first obstructed search. Only connections to the query's
 * ends need new clearance tests.
 */
export function builtRouteFloorSearch(
  floor: IBuiltRouteFloor,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3[] | null {
  if (isBuiltRouteFloorSweepClear(floor, from, to)) return [from, to];
  const visibility: readonly Float64Array[] =
    (floor.cornerDistances ??= prepareCornerDistances(floor));
  const corners: number = floor.corners.length;
  const nodes: IAutoMovieVector3[] = [...floor.corners, from, to];
  const start: number = corners;
  const goal: number = corners + 1;
  const travelled: number[] = nodes.map((): number => Infinity);
  const back: number[] = nodes.map((): number => -1);
  const closed: boolean[] = nodes.map((): boolean => false);
  const heap: IBinaryMinHeap<ISearchEntry> = createBinaryMinHeap(
    (a: ISearchEntry, b: ISearchEntry): boolean =>
      a.estimate < b.estimate || (a.estimate === b.estimate && a.node < b.node),
  );
  travelled[start] = 0;
  heap.push({ node: start, estimate: distance(from, to) });
  while (heap.size() > 0) {
    const { node }: ISearchEntry = heap.pop();
    if (closed[node] === true) continue;
    closed[node] = true;
    if (node === goal) break;
    for (let next: number = 0; next < nodes.length; ++next) {
      if (closed[next] === true || next === start || (node === start && next === goal)) continue;
      // An edge is taken when it is strictly shorter and clear. Testing the
      // length first skips the clearance sweep for edges that could not
      // relax anyway, and takes the same edges.
      const fixed: boolean = node < corners && next < corners;
      const length: number = fixed
        ? visibility[Math.max(node, next)]![Math.min(node, next)]!
        : distance(nodes[node]!, nodes[next]!);
      const reach: number = travelled[node]! + length;
      if (reach >= travelled[next]!) continue;
      if (!fixed && !isBuiltRouteFloorSweepClear(floor, nodes[node]!, nodes[next]!)) continue;
      travelled[next] = reach;
      back[next] = node;
      heap.push({ node: next, estimate: reach + distance(nodes[next]!, to) });
    }
  }
  if (back[goal] === -1) return null;
  const path: IAutoMovieVector3[] = [];
  for (let node: number = goal; node !== -1; node = back[node]!)
    path.push(nodes[node]!);
  return path.reverse();
}

/** Prepare each visible corner distance once; blocked pairs stay infinite. */
function prepareCornerDistances(
  floor: IBuiltRouteFloor,
): readonly Float64Array[] {
  return floor.corners.map((to, index): Float64Array => {
    const row: Float64Array = new Float64Array(index);
    for (let prior: number = 0; prior < index; ++prior) {
      const from: IAutoMovieVector3 = floor.corners[prior]!;
      row[prior] = isBuiltRouteFloorSweepClear(floor, from, to)
        ? distance(from, to)
        : Infinity;
    }
    return row;
  });
}

/**
 * One heap entry: a node and its travelled-plus-remaining estimate.
 */
interface ISearchEntry {
  node: number;
  estimate: number;
}

/** Measure horizontal distance in metres. */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}
