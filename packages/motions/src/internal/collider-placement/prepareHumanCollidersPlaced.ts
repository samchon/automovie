import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";

/**
 * Prepare world placement for selected collider bones.
 *
 * Bone selection is captured once. Each read omits absent bones and returns
 * matching profile entries in order, including repeated entries.
 */
export function prepareHumanCollidersPlaced<Prepared = undefined>(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
  prepare?: (
    segment: IAutoMovieMotionHumanColliders.ISegment,
    place: number,
  ) => Prepared,
): (
  bones: IAutoMovieResolvedBones,
) => IHumanColliderPlacementPlaced<Prepared>[] {
  const selected: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        requested.some((bone): boolean => bone === segment.bone),
    );
  return prepareHumanColliderPlacementPlace(selected, prepare);
}
