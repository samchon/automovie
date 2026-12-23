import type { IAutoMovieFilmOptics } from "@automovie/interface";

/**
 * Three glare kernels a film may state in `IAutoMovieFilmOptics.glare` when it
 * has no measured lens.
 *
 * An approximation of a lens point-spread function as Spencer, Shirley,
 * Zimmerman and Greenberg describe it ("Physically-based glare effects for
 * digital images", SIGGRAPH 1995): a narrow core that softens the edge of a
 * highlight, and wider skirts that veil the surrounding frame. The values are
 * chosen for the look, not fitted to any lens; at a 720-pixel frame the deviations
 * are 1.44, 7.2 and 36 pixels and the combined centre weight is 0.0470.
 */
export const AutoMovieGeometryFilmGlareKernels: readonly IAutoMovieFilmOptics.IGlareKernel[] =
  [
    { deviation: 0.002, weight: 0.6 },
    { deviation: 0.01, weight: 0.3 },
    { deviation: 0.05, weight: 0.1 },
  ];
