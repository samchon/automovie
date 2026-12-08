import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An arm's goal on the posed bones, the face looking along `forward`. */
export type IArm = (
  bones: IAutoMovieResolvedBones,
  forward: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal;
