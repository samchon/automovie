import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Measure support along a direction at one pose.
 *
 * By default, use each selected part's colliders or, when it has none, its
 * drawn vertices. Refuse an absent part or a selection with no geometry.
 */
export interface IAutoMovieModelExtentRequest {
  readonly type: "extent";
  readonly state: IAutoMovieModelReader.IState;
  /** Part ids, or null for the complete model. */
  readonly parts: readonly string[] | null;
  /**
   * Measure only physical shapes.
   *
   * With null parts, skip parts without colliders. Otherwise require a
   * collider on every named part. Refuse a selection with no colliders.
   */
  readonly geometry?: "solids";
  /** Unit direction in the model frame. */
  readonly along: IAutoMovieVector3;
}
