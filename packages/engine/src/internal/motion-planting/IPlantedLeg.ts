import type {
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

/**
 * One planted leg, its foot's index and its chain.
 */
export interface IPlantedLeg {
  index: number;
  chain: IAutoMoviePlantChain;
  place: (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null;
}
