import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanFootPath,
  IAutoMovieHumanFootSurface,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFootPath } from "../../../internal/foot/foot-path/humanFootPath";
import { humanFootPathMinimum } from "../../../internal/foot/foot-path/humanFootPathMinimum";

/**
 * Samples generated loft paths for the optional rigid foot display, never a construction input.
 */
export namespace AutoMovieHumanFootPath {
  /**
   * Sample an objective at 64 phases and refine its best bracket by 40 golden-section steps.
   * Returns the lowest score among those evaluations. An arbitrary objective
   * need not be unimodal, so neither the bracket nor the global minimum is
   * certified. The caller names a display objective; no loft point is moved.
   */
  export function minimum(
    address: IAutoMovieHumanFootPath.IAddress,
    score: IAutoMovieHumanFootPath.MinimumScore,
  ): IAutoMovieResult<
    IAutoMovieHumanFootPath.IMinimum,
    IAutoMovieGeometryError,
    IAutoMovieHumanFootPath.IMinimum | null
  > {
    return humanFootPathMinimum(address, score);
  }

  /**
   * Copy the retained phase samples into physical metres and measure their
   * projected extents and cyclic chord-polygon perimeter. These are sampled
   * descriptors, not continuous loft extrema or exact curve arclength.
   */
  export function path(
    address: IAutoMovieHumanFootPath.IAddress,
    phases: number[],
    scale: number,
  ): IAutoMovieResult<IAutoMovieHumanFootSurface.IPath, IAutoMovieGeometryError, null> {
    return humanFootPath(address, phases, scale);
  }
}
