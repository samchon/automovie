import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";

/** One articulated entity with a separate world placement. */
export interface IAutoMovieModelEntityPoseSample {
  readonly type: "entityPose";
  /** Posed model-space parts in the order of the rest model. */
  readonly parts: readonly IAutoMovieModelPart[];
  /** Model origin in world metres. Apply exactly once to the posed parts. */
  readonly placement: IAutoMovieTransform;
}
