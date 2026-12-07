import type {
  IAutoMovieSeededChainFit,
  IAutoMovieSolvedChainPlant,
} from "@automovie/interface";

export interface IFitHingedChainBendResult {
  candidate: IAutoMovieSolvedChainPlant;
  fitted: IAutoMovieSeededChainFit | null;
}
