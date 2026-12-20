import type { IAutoMovieLoftChain } from "@automovie/interface";

import { AutoMovieGeometryLoftSection } from "../../../geometry/loft/AutoMovieGeometryLoftSection";

/**
 * Tell whether a chain's interval owners and layers carry second-order jets.
 *
 * Projection curvatures are required only by coefficient intervals. This is not
 * full validation.
 */
export function carries(chain: IAutoMovieLoftChain): boolean {
  return (
    chain.solid !== undefined ||
    (AutoMovieGeometryLoftSection.regular(chain) &&
      chain.layers.every(
        (l: IAutoMovieLoftChain.ILayer): boolean =>
          l.frame !== undefined &&
          l.frameSlopes !== undefined &&
          l.frameCurvatures !== undefined,
      ))
  );
}
