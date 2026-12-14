import { AutoMovieCoreMath } from "@automovie/core";

export interface IFootwearLean {
  nearest: AutoMovieCoreMath.IBracketedMinimumResult;
  fit: (reach: number, shallow: boolean) => number;
}
