import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One modeled glove-contact shape, with a conservative local enclosing box. */
export interface IHumanGloveProbe {
  bone: AutoMovieHumanoidBone;
  shape: string;
  digit: boolean;
  bounds(pose: IAutoMovieRigidTransform): IAutoMoviePropBox;
  corners: readonly IAutoMovieVector3[];
  lever: number;
  place(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform;
}
