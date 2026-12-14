import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { searchBuiltRouteFloor } from "./searchBuiltRouteFloor";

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
 * are the bends of the taut path themselves, so no funnel is needed.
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
  return searchBuiltRouteFloor(floor, from, to, false);
}
