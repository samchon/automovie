import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionSample,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The retargeted clip's own body at one second, before any contact. */
export interface IContactClip {
  time: number;
  sample: IAutoMovieMotionSample;
  bones: IAutoMovieResolvedBones;
  frame: (bone: AutoMovieHumanoidBone) => IAutoMovieRigidTransform;
}
