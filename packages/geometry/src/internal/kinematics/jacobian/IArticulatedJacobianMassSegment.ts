import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One mass-bearing segment for exact subtree centre-of-mass differentiation. */
export interface IArticulatedJacobianMassSegment {
  readonly bone: AutoMovieHumanoidBone;
  readonly mass: number;
  readonly localCenter: IAutoMovieVector3;
}
