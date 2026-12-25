import type { IAutoMovieVector3 } from "@automovie/interface";

/** The parts under a strap, as its centre line meets them. */
export interface IWrapSurroundings {
  /** A ball around all of them, `null` where there are none. */
  readonly ball: { readonly centre: IAutoMovieVector3; readonly radius: number } | null;

  /**
   * Go through the parts that a straight bar is nearer to than `within`. The bar is read again
   * for each part, so a reader may move its ends.
   */
  readonly meet: (
    a: () => IAutoMovieVector3, b: () => IAutoMovieVector3, within: number,
    hear: (
      distance: number,
      out: IAutoMovieVector3,
      at: IAutoMovieVector3,
    ) => void,
  ) => void;
}
