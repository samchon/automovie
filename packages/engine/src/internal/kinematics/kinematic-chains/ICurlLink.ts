import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

/** One curled bone with its index and its clamp under the skeleton. */
export interface ICurlLink {
  bone: AutoMovieHumanoidBone;
  index: number;
  clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;
}
