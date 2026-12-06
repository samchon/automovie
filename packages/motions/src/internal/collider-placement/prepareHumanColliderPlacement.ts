import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";

/**
 * Prepare world placement for a body's collider profile.
 *
 * Reads omit absent bones, preserve profile order and share neutral shapes.
 */
export function prepareHumanColliderPlacement(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[] {
  return prepareHumanColliderPlacementPlace(body.colliders.segments);
}
