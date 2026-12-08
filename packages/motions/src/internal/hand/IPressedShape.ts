import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** A hand shape and the angles it holds. */
export interface IPressedShape {
  shape: IAutoMovieMotionHumanHand.Shape;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
