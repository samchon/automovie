import type { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Prepare routes for human locomotion on a navigation mesh. */
export namespace AutoMovieMotionHumanNavigation {
  /** A walking route request on a prepared horizontal mesh. */
  export interface IWalkPath {
    /** The prepared query for the walkable floor and the body's clearance. */
    mesh: Pick<AutoMovieEngineNavigationMesh.IPrepared, "route">;

    /** The standing entry's floor point on the mesh, in world metres. */
    from: IAutoMovieVector3;

    /** The destination floor point on the mesh, in world metres. */
    to: IAutoMovieVector3;
  }

  /**
   * Query a prepared mesh for one continuous walking path.
   *
   * The mesh owns the clearance and route search. Its corridor query uses
   * Recast/Detour `9f4ce64458df`, `DetourNavMeshQuery.cpp`.
   *
   * @param props The mesh and the endpoints in world metres.
   * @returns The route's ordered waypoints after the standing entry.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on the mesh's refusal axis,
   *   or `parameter` on `path` for zero length and `links` for a route with
   *   authored crossings. Author the crossings separately.
   */
  export function walkPath(
    props: IWalkPath,
  ): readonly [IAutoMovieVector3, ...IAutoMovieVector3[]] {
    const routed: ReturnType<AutoMovieEngineNavigationMesh.IPrepared["route"]> =
      props.mesh.route(props.from, props.to);
    if (!routed.success)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: routed.axis,
        value: routed.value,
        reason: `the navigation mesh refused the floor route (${routed.type})`,
        fix: routed.fix,
      });
    const { length, links, waypoints }: AutoMovieEngineNavigationMesh.IRoute =
      routed.value;
    AutoMovieMotionHumanRefusal.Bound.above("path", length, 0, "m");
    AutoMovieMotionHumanRefusal.Bound.within("links", links.length, 0, 0);
    const [, first, ...remaining]: IAutoMovieVector3[] = waypoints;
    return [first!, ...remaining];
  }
}
