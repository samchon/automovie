import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Measure support along a direction at one pose.
 *
 * By default, use each selected part's colliders or, when it has none, its
 * drawn vertices. An absent part is told and left out, and a selection without any
 * geometry has no extent.
 */
export interface IAutoMovieModelExtentRequest {
  readonly type: "extent";
  readonly state: IAutoMovieModelReader.IState;
  /** Part ids, or null for the complete model. */
  readonly parts: readonly string[] | null;
  /**
   * Measure only physical shapes.
   *
   * With null parts, skip parts without colliders. A named part without one
   * is told and left out. A selection with no colliders has no extent.
   */
  readonly geometry?: "solids";
  /** Unit direction in the model frame. Another length is told, and the direction taken. */
  readonly along: IAutoMovieVector3;
}
