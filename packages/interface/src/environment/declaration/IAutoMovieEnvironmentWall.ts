import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentWallReference } from "./IAutoMovieEnvironmentWallReference";

/**
 * A wall that differs from the rest of its building. Absent an `edge`, it is
 * every straight wall between its two sides.
 */
export interface IAutoMovieEnvironmentWall extends IAutoMovieEnvironmentWallReference {
  /**
   * Its thickness, metres; the building's when absent.
   *
   * @exclusiveMinimum 0
   */
  thickness?: number;

  /** Its faces; the building's when absent. */
  finish?: IAutoMovieEnvironmentFinish;

  /**
   * The face of each of its straight walls, as a ring of corners, metres: `x` along
   * the wall from one corner of its centre line and `y` up its face from the floor.
   * A gable, a parapet or a stepped top is such a ring. Absent, it is the rectangle
   * from corner to corner that reaches the storey's height. Where two walls meet, both
   * end where their inner and their outer faces do.
   *
   * @minItems 3
   */
  outline?: readonly IAutoMovieVector2[];

  /**
   * How far it leans from the upright about its foot, degrees, its top toward `to`;
   * upright when absent. What goes through it leans with it, and the space of a room
   * stays the upright one over its plan.
   *
   * @exclusiveMinimum -90
   * @exclusiveMaximum 90
   */
  lean?: number;

  /**
   * Cutout pieces released from this wall face as independent rest placements
   * that a staged body can replace at a declared instant (#8818).
   */
  readonly releases?: readonly IAutoMovieEnvironmentWall.IRelease[];
}

export namespace IAutoMovieEnvironmentWall {
  /** One releasable solid piece cut from a wall, floor, or roof face (#8818). */
  export interface IRelease {
    /** Literal piece id unique within the wall. */
    readonly id: string;
    /**
     * Closed 2D polygon on the wall face in metres (`x` along wall, `y` up).
     *
     * @minItems 3
     */
    readonly outline: readonly IAutoMovieVector2[];
    /**
     * Piece thickness override in metres; defaults to the wall thickness.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness?: number;
    /**
     * Material density in kilograms per cubic metre for piece mass computation.
     *
     * @exclusiveMinimum 0
     */
    readonly densityKgPerM3?: number;
  }
}
