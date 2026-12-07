import {
  AutoMovieHumanoidBone,
  type IAutoMoviePlantChain,
} from "@automovie/interface";

/**
 * A contact's effector, its bone index and the chain that solves it.
 */
export interface IContactEffector {
  effector: AutoMovieHumanoidBone;
  bone: number;
  chain: IAutoMoviePlantChain;
}
