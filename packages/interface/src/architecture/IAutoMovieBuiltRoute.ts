import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieBuiltConnector } from "./IAutoMovieBuiltConnector";

/**
 * Inputs, routes and refusals of the deterministic walking-route planner
 * `AutoMovieEngineBuiltRoute.plan` over a built environment.
 *
 * A route runs on walkable surfaces and through declared connectors only, and
 * keeps a disc of the stated radius clear of every floor edge, hole rim and
 * staged obstacle. It uses only what is open at the planned time and high
 * enough for the mover. When no such route exists, the planner refuses with the
 * cause and a fix instead of walking as far as it can.
 */
export namespace IAutoMovieBuiltRoute {
  /** What a route is planned from. */
  export interface IProps {
    /** Where the mover stands. */
    from: IEnd;

    /** Where it arrives. */
    to: IEnd;

    /**
     * The mover's disc radius in metres, positive: half a walker's shoulder
     * breadth, or a wheelchair's half width. The route keeps this distance from
     * every edge of the floor it crosses and from every obstacle.
     */
    radius: number;

    /**
     * The mover's standing height in metres. A connector whose clear height is
     * lower is not taken, and a room whose stated volume does not reach this
     * far above its floor is not walked.
     */
    height: number;

    /**
     * Shot-local second the route is walked at. A surface or connector whose
     * `availableFrom` is later is not used.
     */
    at: number;

    /**
     * Ramer–Douglas–Peucker tolerance in metres for simplifying the route. A
     * floor point is dropped only when the shortcut still keeps the radius, and
     * a connector point only within the connector's width margin. Zero or a
     * negative value keeps every bend.
     */
    tolerance: number;

    /**
     * Static footprints the route walks round, such as staged furniture; none
     * when absent.
     */
    obstacles?: readonly IObstacle[];
  }

  /** One end of a route. */
  export interface IEnd {
    /** The logical space it is in; an undeclared id throws. */
    space: string;

    /** World metres; only `x` and `z` are read. */
    point: IAutoMovieVector3;
  }

  /** A static footprint in one logical space. */
  export interface IObstacle {
    /** The logical space whose floors it stands on. */
    space: string;

    /**
     * A simple ring of at least three world points in either winding; only `x`
     * and `z` are read.
     */
    footprint: readonly IAutoMovieVector3[];
  }

  /** A planned route, or the reason none exists. */
  export type IResult =
    | ISuccess
    | IOffFloor
    | ICramped
    | IUnavailable
    | ILowHeadroom
    | IUnreachable;

  /** A planned route. */
  export interface ISuccess {
    /** Selects a planned route. */
    success: true;

    /** The route. */
    value: IRoute;
  }

  /** A clear route from one end to the other. */
  export interface IRoute {
    /**
     * World waypoints from the start to the goal. A floor point takes its
     * surface's height and a connector point keeps its authored height. The
     * list passes unchanged as `IAutoMovieFollowPathMotion.IProps.waypoints` or
     * as an `IAutoMovieCrowdAgent.goal`. A route from a point to itself has one
     * waypoint.
     */
    waypoints: IAutoMovieVector3[];

    /** The same route split where it changes between floor and connector. */
    legs: ILeg[];

    /** Length of the waypoint polyline in metres, measured in 3D. */
    length: number;
  }

  /** One stretch of a route. */
  export type ILeg = IFloorLeg | IConnectorLeg;

  /** A stretch across one walkable surface. */
  export interface IFloorLeg {
    /** Selects a floor stretch. */
    type: "floor";

    /** The logical space crossed. */
    space: string;

    /** The walkable surface id walked on. */
    surface: string;

    /** World waypoints of the stretch, its two ends included. */
    waypoints: IAutoMovieVector3[];
  }

  /** A stretch through one connector. */
  export interface IConnectorLeg {
    /** Selects a connector stretch. */
    type: "connector";

    /** The connector traversed. */
    connector: string;

    /** The connector's traversal family, so a writer can choose the gait. */
    kind: IAutoMovieBuiltConnector["kind"];

    /** The space it is entered from. */
    from: string;

    /** The space it is left into. */
    to: string;

    /**
     * World waypoints: from the clear floor point beside the entry stop,
     * through the authored route, to the clear floor point beside the exit
     * stop.
     */
    waypoints: IAutoMovieVector3[];
  }

  /** An end lies on no walkable surface of its space. */
  export interface IOffFloor {
    /** Selects a refusal. */
    success: false;

    /** Selects the off-floor refusal. */
    type: "off-floor";

    /** Which end. */
    end: "from" | "to";

    /** The space the end was given in. */
    space: string;

    /** What is wrong. */
    reason: string;

    /** How to fix it. */
    remedy: string;
  }

  /** An end lies on a floor but closer than the radius to one of its edges. */
  export interface ICramped {
    /** Selects a refusal. */
    success: false;

    /** Selects the cramped refusal. */
    type: "cramped";

    /** Which end. */
    end: "from" | "to";

    /** The space the end was given in. */
    space: string;

    /**
     * The end's largest distance in metres to the nearest edge, over the
     * walkable surfaces holding it.
     */
    clearance: number;

    /** What is wrong. */
    reason: string;

    /** How to fix it. */
    remedy: string;
  }

  /**
   * An end lies only on walkable surfaces that are not yet available at the
   * planned time.
   */
  export interface IUnavailable {
    /** Selects a refusal. */
    success: false;

    /** Selects the unavailable refusal. */
    type: "unavailable";

    /** Which end. */
    end: "from" | "to";

    /** The space the end was given in. */
    space: string;

    /** The earliest-available surface holding the end. */
    surface: string;

    /** The shot-local second that surface becomes available. */
    availableFrom: number;

    /** What is wrong. */
    reason: string;

    /** How to fix it. */
    remedy: string;
  }

  /**
   * An end stands clear on a floor, but its space's stated volume does not
   * reach the mover's height above the floor there.
   */
  export interface ILowHeadroom {
    /** Selects a refusal. */
    success: false;

    /** Selects the low-headroom refusal. */
    type: "low-headroom";

    /** Which end. */
    end: "from" | "to";

    /** The space the end was given in. */
    space: string;

    /** What is wrong. */
    reason: string;

    /** How to fix it. */
    remedy: string;
  }

  /** Both ends stand clear, but no clear route joins them. */
  export interface IUnreachable {
    /** Selects a refusal. */
    success: false;

    /** Selects the unreachable refusal. */
    type: "unreachable";

    /** Ids of the spaces reached from the start, in code-unit order. */
    reached: string[];

    /**
     * What stops the route at the edge of the reached spaces, sorted by type
     * and then by id. Empty when nothing declared leads out of them.
     */
    blockers: IBlocker[];

    /** What is wrong. */
    reason: string;

    /** How to fix it. */
    remedy: string;
  }

  /** One cause that stops a route. */
  export type IBlocker =
    | INarrowConnector
    | ILowConnector
    | IClosedConnector
    | IOneWayConnector
    | ILandingOffFloor
    | ICrampedLanding
    | IUnavailableLanding
    | ILowLanding
    | IFloorSplit
    | IOpeningWithoutConnector;

  /** A connector narrower than the mover. */
  export interface INarrowConnector {
    /** Selects a narrow connector. */
    type: "narrow-connector";

    /** The connector. */
    connector: string;

    /** Its least usable width in metres. */
    width: number;
  }

  /** A connector lower than the mover. */
  export interface ILowConnector {
    /** Selects a low connector. */
    type: "low-connector";

    /** The connector. */
    connector: string;

    /** Its least clear height in metres. */
    clearHeight: number;
  }

  /** A connector that does not open until after the planned time. */
  export interface IClosedConnector {
    /** Selects a closed connector. */
    type: "closed-connector";

    /** The connector. */
    connector: string;

    /** The shot-local second it opens. */
    availableFrom: number;
  }

  /**
   * A connector that runs only from an unreached space into a reached one: it
   * is authored one-way, or its current operating state drives it that way.
   */
  export interface IOneWayConnector {
    /** Selects a one-way connector. */
    type: "one-way-connector";

    /** The connector. */
    connector: string;
  }

  /** A connector stop that lies on no walkable surface of its space. */
  export interface ILandingOffFloor {
    /** Selects an off-floor stop. */
    type: "landing-off-floor";

    /** The connector. */
    connector: string;

    /** The space the stop serves. */
    space: string;
  }

  /** A connector stop with no clear floor point beside it. */
  export interface ICrampedLanding {
    /** Selects a cramped stop. */
    type: "cramped-landing";

    /** The connector. */
    connector: string;

    /** The space the stop serves. */
    space: string;
  }

  /**
   * A connector stop that lies only on walkable surfaces not yet available at
   * the planned time.
   */
  export interface IUnavailableLanding {
    /** Selects an unavailable stop. */
    type: "unavailable-landing";

    /** The connector. */
    connector: string;

    /** The space the stop serves. */
    space: string;

    /** The earliest-available surface holding the stop. */
    surface: string;

    /** The shot-local second that surface becomes available. */
    availableFrom: number;
  }

  /**
   * A connector stop whose clear floor point lies where its space's stated
   * volume does not reach the mover's height.
   */
  export interface ILowLanding {
    /** Selects a low stop. */
    type: "low-landing";

    /** The connector. */
    connector: string;

    /** The space the stop serves. */
    space: string;
  }

  /**
   * A reached space whose floors fall apart at this radius: a stop or the goal
   * on its floors cannot be reached from where the route stands.
   */
  export interface IFloorSplit {
    /** Selects a split floor. */
    type: "floor-split";

    /** The space. */
    space: string;
  }

  /** An opening toward an unreached space that no connector passes through. */
  export interface IOpeningWithoutConnector {
    /** Selects an opening without a connector. */
    type: "opening-without-connector";

    /** The opening. */
    opening: string;

    /** The reached space it opens from. */
    from: string;

    /** The unreached space it opens into. */
    to: string;
  }
}
