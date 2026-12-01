import type {
  IAutoMovieFootprint,
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/**
 * Walkable ground as joined convex polygons, searched for routes round what
 * stands on it.
 *
 * Use it for chases, fleeing crowds and any walk across a dressed set. For
 * rooms, doors and stairs of a built environment use
 * `AutoMovieEngineBuiltRoute`, and for people avoiding each other
 * `AutoMovieEngineMotionCrowd.steer`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineNavigationMesh {
  /** A prism a route goes round. */
  export interface IObstacle {
    /** Its simple ring, world metres, in either winding; `y` is not read. */
    footprint: readonly IAutoMovieVector3[];

    /** Its lowest height, world metres; unlimited when absent. */
    bottom?: number;

    /** Its highest height, world metres; unlimited when absent. */
    top?: number;
  }

  /** A link a route may jump, climb or drop along. */
  export interface ILink {
    /** The link's id. */
    id: string;

    /** Where it starts, world metres. */
    from: IAutoMovieVector3;

    /** Where it ends, world metres. */
    to: IAutoMovieVector3;

    /** What crossing it costs, metres of walking; its length when absent. */
    cost?: number;

    /** Whether it is crossed both ways; false when absent. */
    both?: boolean;
  }

  /** The ground and the body that crosses it. */
  export interface IProps {
    /** The walkable area, world metres, with its holes. */
    area: IAutoMovieFootprint;

    /** The ground's height and normal; level at 0 when absent. */
    ground?: IAutoMovieMotionGround;

    /** What stands on it; none when absent. */
    obstacles?: readonly IObstacle[];

    /** Jumps, climbs and drops; none when absent. */
    links?: readonly ILink[];

    /** The body's radius, metres, positive. */
    radius: number;

    /** The body's height, metres, positive. */
    height: number;

    /** The steepest ground it walks, degrees; 45 when absent. */
    slope?: number;

    /** The highest step it climbs, metres; 0 when absent. */
    step?: number;
  }

  /** A route. */
  export interface IRoute {
    /** The corners, start to end, world metres on the ground. */
    waypoints: IAutoMovieVector3[];

    /** The links crossed, by the waypoint each starts at. */
    links: IRouteLink[];

    /** The route's length, metres. */
    length: number;
  }

  /** A link on a route. */
  export interface IRouteLink {
    /** The waypoint's index. */
    waypoint: number;

    /** The link's id. */
    link: string;
  }

  /** A mesh prepared once for its body's radius. */
  export interface IPrepared {
    /** The convex polygons, world metres on the ground. */
    polygons: readonly (readonly IAutoMovieVector3[])[];

    /** The place on the mesh nearest a point; null when none is near enough. */
    nearest: (
      point: IAutoMovieVector3,
      within: number,
    ) => IAutoMovieVector3 | null;

    /** The shortest route between two points of the mesh. */
    route: (
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
    ) => IAutoMovieEnginePrepared<IRoute> | IAutoMovieEngineRefusal<RouteRefusal>;

    /** Whether a straight walk between two points stays on the mesh. */
    clear: (from: IAutoMovieVector3, to: IAutoMovieVector3) => boolean;
  }

  /** Why a mesh is refused. */
  export type RefusalKind = "radius" | "area" | "link";

  /** Why a route is refused. */
  export type RouteRefusal = "from" | "to" | "unreachable";

  /**
   * Prepares the ground one body can cross, once for every route it takes.
   *
   * `route` gives corners that keep the body's radius from every edge and
   * obstacle, shortest first. A straight walk has two. Pass them to
   * `AutoMovieEngineMotionPath.prepare` or to a crowd agent's goals.
   *
   * A route refuses `from` or `to` (those axes) off the mesh: move it with
   * `nearest`; and `unreachable` (axis `to`): open a way or add a link.
   *
   * Follows recastnavigation 9f4ce64, `Recast/Source/` and
   * `Detour/Source/DetourNavMeshQuery.cpp`, `findPath` and `findStraightPath`,
   * zlib.
   *
   * @param props The ground, obstacles, links and body.
   * @returns The mesh, or a refusal: `radius` (axis `radius`) not positive:
   *   give one that is; `area` (axis `area`) with nowhere the body fits: widen
   *   it; `link` (axis `links[i]`) with an end off the mesh: move it on.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineNavigationMesh.prepare", [props]);
  }
}
