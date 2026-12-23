import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";
import type { IAutoMovieFilmView } from "./IAutoMovieFilmView";

/** Three or more pictures active together, where blends overlap. */
export interface IAutoMovieFilmStack<View = IAutoMovieFilmView> {
  readonly type: "stack";
  /** Every active picture in the order of the edit, those of weight 0 included. */
  readonly layers: readonly IAutoMovieFilmStack.IShare<View>[];
}

export namespace IAutoMovieFilmStack {
  /** One picture with its final part in the mix. */
  export interface IShare<View = IAutoMovieFilmView> {
    readonly layer: IAutoMovieFilmLayer<View>;
    /**
     * Linear weight in the finished picture. All weights together are at most
     * 1. Black takes the rest.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly weight: number;
  }
}
