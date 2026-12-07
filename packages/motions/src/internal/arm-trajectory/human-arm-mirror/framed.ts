import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { flip as humanArmMirrorFlip } from "./flip";
import { reflectShapes as humanArmMirrorReflectShapes } from "./reflectShapes";
import { turn as humanArmMirrorTurn } from "./turn";

/**
 * A collider segment's frame and shapes reflected, whatever carries it (a
 * prop's or an animal's segment, `IAutoMovieMotionHumanColliders.IExternal`).
 * Parameter placed: The segment.
 * Returns: Its mirror image, its other members unchanged.
 */
export function framed<T extends IAutoMovieMotionHumanColliders.IFramed>(
  placed: T,
): T {
  return {
    ...placed,
    pose: {
      ...placed.pose,
      position: humanArmMirrorFlip(placed.pose.position),
      rotation: humanArmMirrorTurn(placed.pose.rotation),
    },
    shapes: humanArmMirrorReflectShapes(placed.shapes),
  };
}
