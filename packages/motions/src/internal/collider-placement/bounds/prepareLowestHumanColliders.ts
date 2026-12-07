import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import {
  prepareHumanColliderPlacementLowest,
} from "./prepareHumanColliderPlacementLowest";

/**
 * Exact floor minimum from every current placed shape, world metres.
 */
export function prepareLowestHumanColliders(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => number {
  return prepareHumanColliderPlacementLowest(body.colliders.segments);
}
