import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The fixed frame demand and the actual support points placed on those frames
 * at an action ratio.
 */
export interface ISupport {
  bones: readonly AutoMovieHumanoidBone[];
  points(frames: IAutoMovieResolvedBones, ratio: number): IAutoMovieVector3[];
}
