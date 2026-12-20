import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type { IAutoMovieFilmPassPlan } from "@automovie/interface";

import type { IRenderTargetAllocation } from "./IRenderTargetAllocation";

import { renderDepthTexelBytes } from "./renderDepthTexelBytes";

const readTextureFormatBytes = AutoMovieGeometryRenderInventoryOperations.readTextureFormatBytes;

/**
 * Price a film pass's targets: a depth texture is an allocation of its own, a
 * depth buffer adds only its bytes.
 */
export function measureFilmPassTargets(
  targets: readonly IAutoMovieFilmPassPlan.ITarget[],
): IRenderTargetAllocation {
  let count: number = 0;
  let bytes: number = 0;
  for (const target of targets) {
    count += target.depth === "texture" ? 2 : 1;
    bytes +=
      target.width *
      target.height *
      (readTextureFormatBytes(target.format)! +
        (target.depth === null ? 0 : renderDepthTexelBytes));
  }
  return { targets: count, bytes };
}
