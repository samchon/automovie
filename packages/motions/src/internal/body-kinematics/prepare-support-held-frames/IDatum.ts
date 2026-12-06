import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The anatomical datum the key's support fit constrained: its bone and its
 * world place on posed bones.
 */
export interface IDatum {
  bone: AutoMovieHumanoidBone;
  world: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
}
