import type { IAutoMovieStationHermite } from "../../geometry/curve/IAutoMovieStationHermite";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import { flattenSectionFrame } from "./flattenSectionFrame";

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
