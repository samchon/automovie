import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import type { IRouteBorder } from "./IRouteBorder";
import type { IRouteFoot } from "./IRouteFoot";

/** Every ground of a scene, read at points and across gaps. */
export interface IRouteGround {
  /**
   * The ground that a contact meets at a point, or null where there is none.
   *
   * It is the highest one within reach of the expected height, because a lower one
   * lies under it, and else the nearest one.
   *
   * @param near Expected height, metres.
   * @param reach Greatest height that a contact rises or drops at once, metres.
   */
  foot(x: number, z: number, near: number, reach: number): IRouteFoot | null;

  /**
   * The gap around a point without ground, along a unit direction. The contact is
   * carried on the line between both rims.
   *
   * @param near Expected height, metres.
   * @param reach Greatest height between a rim and the expected height, metres.
   * @returns Null where one side has no rim.
   */
  gap(
    x: number,
    z: number,
    dx: number,
    dz: number,
    near: number,
    reach: number,
  ): IRouteGround.IGap | null;

  /**
   * List the borders within a box on the plan, where a ground ends or its height
   * rule bends: the rings, the lattice of a height field, and the beds of a graded
   * ground with their margins.
   */
  borders(
    min: IAutoMovieEnvironmentPlanPoint,
    max: IAutoMovieEnvironmentPlanPoint,
  ): readonly IRouteBorder[];

  /** Whether a ground has one height and every way open. */
  even(ground: number): boolean;

  /** The unit direction of the one way over a ground, or null where every way is open. */
  onward(ground: number): IAutoMovieEnvironmentPlanPoint | null;
}
export namespace IRouteGround {
  export interface IGap {
    readonly foot: IRouteFoot;
    /** From rim to rim, metres. */
    readonly width: number;
    /** Height between the rims, metres. */
    readonly rise: number;
  }
}
