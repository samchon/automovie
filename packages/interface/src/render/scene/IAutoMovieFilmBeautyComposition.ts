import type { IAutoMovieFilmBeautyLayer } from "./IAutoMovieFilmBeautyLayer";
import type { IAutoMovieFilmColorLayer } from "./IAutoMovieFilmColorLayer";

/**
 * What one film picture is mixed from: its sources, each at its weight.
 *
 * A cut is one source at full weight, a fade is a picture and a colour, a
 * dissolve is two pictures, and any number of shots may overlap. How the
 * weights move over time belongs to the transition that samples them.
 */
export interface IAutoMovieFilmBeautyComposition<
  Layer extends IAutoMovieFilmBeautyLayer = IAutoMovieFilmBeautyLayer,
> {
  /** One source or more, in the order given; their weights sum to one. */
  sources: readonly IAutoMovieFilmBeautyComposition.ISource<Layer>[];
}

/** The sources of a film picture. */
export namespace IAutoMovieFilmBeautyComposition {
  /** A drawn picture or a plain colour. */
  export type ISource<Layer extends IAutoMovieFilmBeautyLayer> =
    | IPicture<Layer>
    | IAutoMovieFilmColorLayer;

  /** One drawn picture. */
  export interface IPicture<Layer extends IAutoMovieFilmBeautyLayer> {
    /** Says that the source is a drawn picture. */
    type: "picture";

    /** The caller's layer, kept without cloning. */
    layer: Layer;

    /**
     * Contribution to the picture, in `[0, 1]`.
     *
     * @minimum 0
     * @maximum 1
     */
    weight: number;
  }
}
