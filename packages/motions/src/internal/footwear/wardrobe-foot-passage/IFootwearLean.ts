import { AutoMovieEngineMath } from "@automovie/engine";

export interface IFootwearLean {
  nearest: AutoMovieEngineMath.IBracketedMinimumResult;
  fit: (reach: number, shallow: boolean) => number;
}
