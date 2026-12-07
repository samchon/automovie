import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

export type DigitAngles = NonNullable<IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone]>;
