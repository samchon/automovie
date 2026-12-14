import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
} from "@automovie/interface";

import { assertFluidSurfaceDomain } from "./assertFluidSurfaceDomain";
import { prepareFluidSurfaceGrid } from "./prepareFluidSurfaceGrid";
import { sampleFluidSurfaceGrid } from "./sampleFluidSurfaceGrid";

/**
 * Bind a fluid domain's fixed lattice once for repeated free-surface reads of
 * its own solved states.
 */
export function prepareFluidSurfaceGeometry(
  domain: IAutoMovieFluidDomain,
): (state: IAutoMovieFluidState) => IAutoMovieFluidSurface {
  const grid: ReturnType<typeof prepareFluidSurfaceGrid> =
    prepareFluidSurfaceGrid(domain);
  return (state: IAutoMovieFluidState): IAutoMovieFluidSurface => {
    assertFluidSurfaceDomain(grid.domain, state.domain);
    return sampleFluidSurfaceGrid(grid, state);
  };
}
