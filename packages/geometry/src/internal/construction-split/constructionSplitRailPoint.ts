import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Package-private registry mapping a split rail's station-only `along(psi)`
 * callback to its combined `(station, point)` reader when backed by a skin cut,
 * avoiding a duplicate surface evaluation during correspondence sampling.
 */
export const constructionSplitRailPoint: WeakMap<
  (psi: number) => IAutoMovieResult<number, IAutoMovieGeometryError, null>,
  (
    psi: number,
  ) => IAutoMovieResult<
    { readonly station: number; readonly point: AutoMovieVector3Tuple },
    IAutoMovieGeometryError,
    null
  >
> = new WeakMap();
