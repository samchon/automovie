import type { IAutoMovieStagedLayer } from "../compiled/IAutoMovieStagedLayer";

/** Matter over the surface of a link of a body, with moments that may not have a second yet. */
export interface IAutoMovieResolvedLayer extends Omit<
  IAutoMovieStagedLayer,
  "body" | "lays" | "given"
> {
  /** What is laid down. */
  readonly lays: readonly IAutoMovieResolvedLayer.ILay[];
}
export namespace IAutoMovieResolvedLayer {
  /** Matter that is laid down evenly between two moments. */
  export interface ILay extends Omit<IAutoMovieStagedLayer.ILay, "interval"> {
    /** Number of the moment at which it begins. */
    readonly begin: number;

    /** Number of the moment at which it ends. */
    readonly end: number;

    /** The layer that it was taken from, or `null` where none is stated. */
    readonly of: IOrigin | null;
  }

  /** A layer of the staging. */
  export interface IOrigin {
    /** Number of the body. */
    readonly body: number;

    /** Number of the layer among those of the body. */
    readonly layer: number;
  }
}
