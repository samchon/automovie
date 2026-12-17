import type {
  AutoMovieHumanoidBone,
  IAutoMovieTransform,
} from "@automovie/interface";

/** Parent and local rest required of a mapped source bone. */
export interface IValidateMotionBindingExpected {
  parent: AutoMovieHumanoidBone | null;
  rest: IAutoMovieTransform;
}
