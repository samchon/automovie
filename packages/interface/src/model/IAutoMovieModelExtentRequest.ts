import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Measure support along a direction at one pose.
 *
 * For each selected part use its colliders, or its drawn vertices when it
 * has no collider. Refuse an absent part or a selection with no geometry.
 */
export interface IAutoMovieModelExtentRequest {
  readonly type: "extent";
  readonly state: IAutoMovieModelReader.IState;
  /** Part ids, or null for the complete model. */
  readonly parts: readonly string[] | null;
  /** Unit direction in the model frame. */
  readonly along: IAutoMovieVector3;
}
