import type { IAutoMovieFilmFiller } from "./IAutoMovieFilmFiller";
import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";
import type { IAutoMovieFilmView } from "./IAutoMovieFilmView";

/** Pictures active together where blends overlap or a layer lies over the entries. */
export interface IAutoMovieFilmStack<View = IAutoMovieFilmView> {
  readonly type: "stack";
  /** The gap under the pictures and its final weight. Absent over plays. */
  readonly filler?: Pick<IAutoMovieFilmFiller, "entryId" | "filler"> & { readonly weight: number };
  /** Every active picture from the bottom to the top, those of weight 0 included. */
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
