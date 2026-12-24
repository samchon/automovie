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
}
