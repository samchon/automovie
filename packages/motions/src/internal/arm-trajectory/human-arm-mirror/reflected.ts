import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { framed as humanArmMirrorFramed } from "./framed";
import { opposite as humanArmMirrorOpposite } from "./opposite";

/**
 * Another body's placed colliders reflected.
 * Parameter placed: The colliders.
 * Returns: Their mirror image.
 */
export function reflected(
  placed: IAutoMovieMotionHumanColliders.IPlaced,
): IAutoMovieMotionHumanColliders.IPlaced {
  return {
    ...humanArmMirrorFramed(placed),
    bone: humanArmMirrorOpposite(placed.bone),
  };
}
