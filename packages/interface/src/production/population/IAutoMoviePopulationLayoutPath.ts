import type { IAutoMovieMotionSpatialPath } from "../../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMoviePopulationDressing } from "./IAutoMoviePopulationDressing";

/**
 * Members one after another along a course: a route of the world, an arc or any
 * line through stated points, such as a spiral of seats or a queue on a stair.
 *
 * Several rows along one course are blocks with different `side`.
 */
export interface IAutoMoviePopulationLayoutPath {
  /** The members stand along a course. */
  kind: "path";

  /** What they stand along. */
  along:
    | IAutoMoviePopulationLayoutPath.IRoute
    | IAutoMoviePopulationLayoutPath.IArc
    | IAutoMoviePopulationLayoutPath.ILine;

  /**
   * Distance from each member to the next, measured along the course from its
   * start, metres. Absent, the members share the whole length evenly.
   *
   * @exclusiveMinimum 0
   */
  spacing?: number;

  /**
   * Whether members that share the length stand on both ends of the course. False
   * when absent, which leaves half a gap before the first and behind the last.
   */
  ends?: boolean;

  /** Offset of every member to the right of the course, metres; 0 when absent. */
  side?: number;

  /**
   * Greatest seeded offset to either side of that, metres; 0 when absent.
   *
   * @minimum 0
   */
  lateralJitter?: number;

  /**
   * Which way each member faces, degrees counterclockwise from the direction of
   * the course as seen from above: 0 along it, 90 to its left. Absent, all face
   * as the population. A cue that rearranges the members leaves them the way
   * that they face by the design.
   */
  facing?: number;

  /** How far a member may stand off its place; exact places when absent. */
  dressing?: IAutoMoviePopulationDressing;
}

/** Named shapes of `IAutoMoviePopulationLayoutPath`. */
export namespace IAutoMoviePopulationLayoutPath {
  /**
   * A route of the world. The route alone places the members in plan, and the
   * anchor gives their height.
   */
  export interface IRoute {
    /** Id of the route. */
    route: string;
  }

  /** A level arc about the origin of the frame. */
  export interface IArc {
    /**
     * Radius, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /** Angle of its start, degrees from +Z towards +X. */
    from: number;

    /** Angle of its end; at most a turn away, and a whole turn is a ring. */
    to: number;
  }

  /** A line through points of the frame. */
  export interface ILine
    extends Pick<
      IAutoMovieMotionSpatialPath,
      "points" | "join" | "closed" | "deviation"
    > {}
}
