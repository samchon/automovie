import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Describe the moving endpoints. Omitted fields come from the fixed shapes.
 */
export interface IStuntFallLiveBlend<Input> {
  fromRoot?: (input: Input) => IAutoMovieVector3;
  toRoot?: (input: Input) => IAutoMovieVector3;
  heading?: (input: Input) => number;
  toYaw?: (input: Input) => number;
  fromPitch?: (input: Input) => number;
  toPitch?: (input: Input) => number;
  toRoll?: (input: Input) => number;
  jointsAt?: (
    weight: number,
    input: Input,
  ) => IAutoMovieMotionHumanPosture["joints"];
}
