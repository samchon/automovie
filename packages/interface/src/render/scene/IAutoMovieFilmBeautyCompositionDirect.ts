import type { IAutoMovieFilmBeautyLayer } from "./IAutoMovieFilmBeautyLayer";

/** One layer output at full contribution. */
export interface IAutoMovieFilmBeautyCompositionDirect<
  Layer extends IAutoMovieFilmBeautyLayer,
> {
  /**
   * Composition branch selecting direct output, black fade, or two-layer
   * dissolve.
   */
  kind: "direct";
  /**
   * Caller layer retained without cloning; direct output uses full
   * contribution.
   */
  layer: Layer;
}
