import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHeldWork,
} from "@automovie/interface";

/** A digit the body has completely, with its goal name and bone chain. */
export interface IDigit {
  name: IAutoMovieMotionHumanHeldWork.Digit;
  goal: AutoMovieHumanDigit;
  bones: readonly AutoMovieHumanoidBone[];
}
