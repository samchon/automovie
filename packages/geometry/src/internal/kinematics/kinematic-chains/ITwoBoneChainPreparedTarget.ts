import type {
  IAutoMovieTwoBoneArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITwoBoneChainPreparedTarget {
  /** Solve this target using the requested bend normal. */
  solve(bendNormal?: IAutoMovieVector3): IAutoMovieTwoBoneArticulation;
}
