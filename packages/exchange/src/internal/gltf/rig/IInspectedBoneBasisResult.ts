import type { IAutoMovieBone, IAutoMovieTransform } from "@automovie/interface";

/** Mapped parent and rest after composing intervening helper nodes. */
export interface IInspectedBoneBasisResult {
  parent: IAutoMovieBone["parent"];
  rest: IAutoMovieTransform;

  /** Transforms folded into `rest`, nearest first. */
  helpers: IAutoMovieTransform[];
}
