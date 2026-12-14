import type { IAutoMovieProjectileFlight } from "@automovie/interface";

/** Dense output used while resolving an individual finite contact search. */
export interface IProjectileDragSearch {
  readonly flight: IAutoMovieProjectileFlight;
  finish(through: number): IAutoMovieProjectileFlight;
}
