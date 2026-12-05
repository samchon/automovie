import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareLowestHumanColliders } from "./prepareLowestHumanColliders";

/**
 * The lowest world height any of a posed body's colliders reaches, metres:
 * the least over the placed shapes of their exact world axis bounds
 * (`physicalShapeBounds`). This is what a body lying or falling rests on, and
 * it is synchronous, unlike the engine's physics geometry, which needs the
 * physics runtime initialised.
 * Parameter body: The body.
 * Returns: The reader of the least world Y of every collider, metres, from its
 * posed bones, world frame.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function prepareHumanCollidersLowest(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => number {
  const lowest: ReturnType<typeof prepareLowestHumanColliders> =
    prepareLowestHumanColliders(body);
  return (bones: IAutoMovieResolvedBones): number => {
    const low: number = lowest(bones);
    if (low === Infinity)
      throw new Error("A body without colliders has no lowest point");
    return low;
  };
}
