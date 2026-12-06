import type {
  IAutoMovieFluidSurface,
  IAutoMovieFluidSurfaceGeometry,
} from "@automovie/interface";

import { assertFluidSurfaceDomain } from "./assertFluidSurfaceDomain";
import { prepareFluidSurfaceGrid } from "./prepareFluidSurfaceGrid";
import { sampleFluidSurfaceGrid } from "./sampleFluidSurfaceGrid";

/** Derive the drawable free surface of one solved state of its own domain. */
export function fluidSurfaceGeometry(
  props: IAutoMovieFluidSurfaceGeometry.IProps,
): IAutoMovieFluidSurface {
  assertFluidSurfaceDomain(props.domain.id, props.state.domain);
  return sampleFluidSurfaceGrid(
    prepareFluidSurfaceGrid(props.domain),
    props.state,
  );
}
