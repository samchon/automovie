import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A placed body and its bounds for cross-body queries. */
export interface IEnteringFrame {
  readonly placed: readonly IAutoMovieMotionHumanColliders.IPlaced[];
  readonly centres: readonly IAutoMovieVector3[];
}
