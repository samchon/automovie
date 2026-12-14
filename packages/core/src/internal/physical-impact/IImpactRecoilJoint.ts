import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
} from "@automovie/interface";

export interface IImpactRecoilJoint {
  bone: AutoMovieHumanoidBone;
  constraint: IAutoMovieJointConstraint | null;
  clamp: ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) | null;
  scaled: (value: number | null) => number | null;
}
