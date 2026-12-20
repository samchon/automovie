import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "./ISolidSurfaceJet1";

/**
 * Package-private registry mapping loft-backed solid surfaces to their
 * first-order `(p, u, v)` jet reader.
 */
export const solidSurfaceJet1: WeakMap<
  IAutoMovieSolidSurface,
  (
    u: number,
    v: number,
  ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>
> = new WeakMap();
