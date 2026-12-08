import type {
  IAutoMovieChainBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The placed mid bone and a live effector base when the chain is unprepared.
 */
export interface IPlaced {
  world: IAutoMovieChainBone;
  effectorBaseRotation?: IAutoMovieQuaternion;
}
