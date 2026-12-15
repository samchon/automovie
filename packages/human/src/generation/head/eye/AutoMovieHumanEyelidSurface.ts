import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConstructionPath,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanEyelidSurface,
  IAutoMovieHumanLoftMesh,
} from "@automovie/interface";

import { humanEyelidSurfaceLoop } from "../../../internal/head/eyelid-surface/humanEyelidSurfaceLoop";

/** Lid bands from an eye's trim loop, their columns starting on the base surface's own derivative across the loop. */
export namespace AutoMovieHumanEyelidSurface {
  /**
   * Lid band from an eye's trim loop on its base chain: one column per lid
   * sample, starting at the loop vertex the sample's outline point
   * projects to, its skin depth and slope taken from the base surface's own
   * derivative across the loop rather than from a cut triangle, so
   * neighbouring columns start from one smooth surface.
   *
   * @param mesh Mesh buffers to grow.
   * @param lid The eye's lid.
   * @param ring Loop vertex of every lid sample, in sample order.
   * @param slopes Unit tangent of the base across the loop, away from the
   *   opening, at every loop vertex.
   * @param emit Triangle sink.
   * @returns Construction paths of the lid margins.
   */
  export function loop(
    mesh: IAutoMovieHumanLoftMesh.IContext,
    lid: IAutoMovieHumanEyelid.ILid,
    ring: readonly number[],
    slopes: readonly AutoMovieVector3Tuple[],
    emit: IAutoMovieHumanEyelidSurface.LoopEmit,
  ): IAutoMovieHumanConstructionPath[] {
    return humanEyelidSurfaceLoop(mesh, lid, ring, slopes, emit);
  }
}
