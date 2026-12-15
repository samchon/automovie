import type { IAutoMovieFilmBeautyCompositionDirect } from "./IAutoMovieFilmBeautyCompositionDirect";
import type { IAutoMovieFilmBeautyCompositionDissolve } from "./IAutoMovieFilmBeautyCompositionDissolve";
import type { IAutoMovieFilmBeautyCompositionFade } from "./IAutoMovieFilmBeautyCompositionFade";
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
  | IAutoMovieFilmBeautyCompositionDirect<Layer>
  | IAutoMovieFilmBeautyCompositionFade<Layer>
  | IAutoMovieFilmBeautyCompositionDissolve<Layer>;
