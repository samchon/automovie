import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One immutable achieved-endpoint construction's reader of its actual
 * targets.
 */
export interface IJumpAirbornePrepared {
  /**
   * Original actual world target's reader at a root, of the flight's ratio.
   */
  (root: IAutoMovieVector3): (ratio: number) => IAutoMovieMotionHumanPosture;
}
