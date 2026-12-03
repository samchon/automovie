import type { IAutoMovieVector3 } from "@automovie/interface";

/** The world particles of the independently prepared glove at one action key. */
export interface IHumanGloveMaterialKey {
  time: number;
  points: readonly IAutoMovieVector3[];
}
