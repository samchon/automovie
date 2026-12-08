import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * The limbs fitted so far, and the arms placed by then.
 */
export interface IStage extends IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  placed: readonly AutoMovieHumanSide[];
}
