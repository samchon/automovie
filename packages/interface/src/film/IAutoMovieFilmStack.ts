import type { IAutoMovieDeliveryCrop } from "../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieFilmFiller } from "./IAutoMovieFilmFiller";
import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";
import type { IAutoMovieFilmView } from "./IAutoMovieFilmView";

/**
 * Pictures active together where blends overlap or a layer lies over the entries.
 *
 * A pixel is the sum of the pictures there, each by its `weight` times
 * `1 - cover` of every window above it that holds the pixel. A picture with a
 * window adds nothing outside it. The filler counts as the lowest picture.
 */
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
     * Linear weight in the finished picture where no window lies above it. At any
     * pixel all weights together are at most 1. Black takes the rest.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly weight: number;
    /** The part of the film to which the picture is limited. Absent, all of it. */
    readonly window?: IWindow;
  }

  /** Where a picture lies in the film, and which part of it. */
  export interface IWindow {
    /**
     * Share of everything under it that the picture covers inside the window.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly cover: number;
    /** Part of the picture that fills `place`. */
    readonly crop: IAutoMovieDeliveryCrop;
    /** Part of the film's picture. */
    readonly place: IAutoMovieDeliveryCrop;
    /**
     * Closed outline from 0 to 1 over `place`, from its top left. The even-odd
     * rule tells its inside. Null for all of `place`.
     */
    readonly matte: readonly IAutoMovieVector2[] | null;
  }
}
