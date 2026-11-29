import type { IAutoMovieFilmBeautyLayer } from "./IAutoMovieFilmBeautyLayer";

/**
 * Closed beauty-composition decision for one sampled film frame. A fade mixes
 * its layer against opaque black; dissolve alpha is the incoming contribution,
 * with the outgoing contribution equal to one minus alpha. The resolver admits
 * unit-interval weights and complementary layers.
 */
export type IAutoMovieFilmBeautyComposition<
  Layer extends IAutoMovieFilmBeautyLayer = IAutoMovieFilmBeautyLayer,
> =
  | IAutoMovieFilmBeautyComposition.IDirect<Layer>
  | IAutoMovieFilmBeautyComposition.IFade<Layer>
  | IAutoMovieFilmBeautyComposition.IDissolve<Layer>;

export namespace IAutoMovieFilmBeautyComposition {
  /** One layer output at full contribution. */
  export interface IDirect<Layer extends IAutoMovieFilmBeautyLayer> {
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

  /** One layer mixed against opaque black by a weight. */
  export interface IFade<Layer extends IAutoMovieFilmBeautyLayer> {
    /**
     * Composition branch selecting direct output, black fade, or two-layer
     * dissolve.
     */
    kind: "fade";
    /**
     * Caller layer retained without cloning; direct output uses full
     * contribution.
     */
    layer: Layer;
    /**
     * Layer contribution against opaque black, in [0,1] after resolver
     * admission.
     */
    weight: number;
  }

  /** Two layers mixed by complementary weights. */
  export interface IDissolve<Layer extends IAutoMovieFilmBeautyLayer> {
    /**
     * Composition branch selecting direct output, black fade, or two-layer
     * dissolve.
     */
    kind: "dissolve";
    /** Earlier layer whose contribution is one minus alpha. */
    outgoing: Layer;
    /** Later layer whose contribution is alpha. */
    incoming: Layer;
    /** Incoming contribution, in [0,1] after complementary-weight admission. */
    alpha: number;
  }
}
