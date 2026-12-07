import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IBoundJoint {
  /*
   * The bone's name.
   */
  joint: AutoMovieHumanoidBone;

  /*
   * The bone's index.
   */
  bone: number;

  /*
   * Its rest position and the inverse of its rest rotation; null where the rest
   * bones have no such bone.
   */
  rest: { position: IAutoMovieVector3; inverse: IAutoMovieQuaternion } | null;
}
