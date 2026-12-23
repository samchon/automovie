
import { flattenSectionFrame } from "./flattenSectionFrame";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieStationHermite } from "../../geometry/curve/IAutoMovieStationHermite";

/**
 * A framed layer's plane as nine `[origin, u, v]` numbers with its slopes and
 * optional curvatures.
 */
export function prepareLoftFrameEnd(
  layer: IAutoMovieLoftChain.ILayer,
): IAutoMovieStationHermite.IEnd {
  return {
    value: flattenSectionFrame(layer.frame!),
    slope: flattenSectionFrame(layer.frameSlopes!),
    ...(layer.frameCurvatures === undefined
      ? {}
      : { curvature: flattenSectionFrame(layer.frameCurvatures) }),
  };
}
