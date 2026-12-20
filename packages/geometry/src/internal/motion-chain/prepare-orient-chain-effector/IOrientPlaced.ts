import type {
  IAutoMovieChainBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * A pose's mid bone and the inverse of the fixed frame between it and the
 * effector.
 */
export interface IOrientPlaced {
  lower: IAutoMovieChainBone;
  restInverse: IAutoMovieQuaternion;
}
