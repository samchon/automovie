import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

/*
 * A joint whose three clinical angles are all known numbers.
 */
export interface IClinicalJoint extends IAutoMovieResolvedJointAngles {
  bone: AutoMovieHumanoidBone;
}
