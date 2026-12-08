import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { readHumanArmObstacleBones } from "./obstacles/readHumanArmObstacleBones";

/**
 * The colliders a forearm may not enter in a pose whose legs are placed: the
 * trunk's, both whole legs' and those of any arm already placed, the segments
 * the tangle audit reads the arm against.
 * Parameter body: The body.
 * Parameter arms: The arms already placed whose upper arm, forearm and hand
 * count; none when absent.
 * Returns: The reader of the placed segments of `prepareTrunk`, of the two
 * legs and of the named arms, at the body's posed bones, world frame, the
 * legs where the pose puts them, and the whole body's placement of every one
 * of those bones; placed there when absent.
 */
export function prepareHumanArmObstacles(
  body: IAutoMovieMotionHumanBody,
  arms: readonly AutoMovieHumanSide[] = [],
): (
  bones: IAutoMovieResolvedBones,
  placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IAutoMovieMotionHumanColliders.IPlaced[] {
  const limbs: readonly AutoMovieHumanoidBone[] =
    readHumanArmObstacleBones(arms);
  const own: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        limbs.some(
          (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
        ),
    );
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace> =
    prepareHumanColliderPlacementPlace(own);
  return (
    bones: IAutoMovieResolvedBones,
    placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IAutoMovieMotionHumanColliders.IPlaced[] =>
    placed === undefined
      ? place(bones)
      : placed.filter(
          (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            limbs.some(
              (bone: AutoMovieHumanoidBone): boolean =>
                bone === segment.bone,
            ),
        );
}
