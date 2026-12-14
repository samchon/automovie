import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

/*
 * A joint of the digit, its variables' places and its effective constraint.
 */
export interface IDigitLink {
  bone: AutoMovieHumanoidBone;
  index: number;

  /*
   * The place of its first variable.
   */
  from: number;

  /*
   * The place past its last variable.
   */
  to: number;

  constraint: IAutoMovieJointConstraint | null;
}
