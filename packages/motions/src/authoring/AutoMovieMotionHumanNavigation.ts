import type { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { readHumanWalkPath } from "../internal/floor-navigation/readHumanWalkPath";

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
    return readHumanWalkPath(props);
  }
}
