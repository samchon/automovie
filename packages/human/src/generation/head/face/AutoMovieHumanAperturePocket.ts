import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAperturePocket,
  IAutoMovieHumanConstructionPath,
  IAutoMovieHumanLoftAperture,
  IAutoMovieHumanLoftMesh,
} from "@automovie/interface";

import { humanAperturePocketLoop } from "../../../internal/root-attachment/aperture-pocket/humanAperturePocketLoop";

/**
 * Inferred nasal pocket, continuing the observed exterior into a rounded
 * closure. Only its rim and exterior tangent are observations. The cubic
 * meridians and their common posterior pole are a closure convention.
 */
export namespace AutoMovieHumanAperturePocket {
  /**
   * Close an opening's trim loop on its base with the same cubic meridians,
   * each starting along the base surface's own tangent into the opening
   * (the reverse of its unit tangent across the loop, away from it), so the
   * rim continues the skin smoothly instead of a cut triangle's plane.
   *
   * @param mesh Mesh buffers to grow.
   * @param aperture The opening.
   * @param ring Loop vertices in order.
   * @param rim The loop's points on its base chain, in the same order, mm.
   * @param slopes Unit tangent of the base across the loop, away from the
   *   opening, at each loop vertex.
   * @param emit Triangle sink.
   */
  export function loop(
    mesh: IAutoMovieHumanLoftMesh.IContext,
    aperture: IAutoMovieHumanLoftAperture,
    ring: readonly number[],
    rim: ReadonlyArray<AutoMovieVector3Tuple>,
    slopes: ReadonlyArray<AutoMovieVector3Tuple>,
    emit: IAutoMovieHumanAperturePocket.LoopEmit,
  ): IAutoMovieHumanConstructionPath[] {
    return humanAperturePocketLoop(mesh, aperture, ring, rim, slopes, emit);
  }
}
