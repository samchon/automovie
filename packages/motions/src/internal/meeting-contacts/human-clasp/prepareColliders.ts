import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";

/**
 * A person's hand as the colliders another hand closes on.
 *
 *   The colliders are the hand, the forearm and every digit on one side,
 *   placed by their posed bones.
 *
 * @param body The person.
 * @returns From their posed bones, world frame, those of the hand, the
 *   forearm and every digit on one side (`HumanClaspClearance.bones`, which
 *   is all the caller poses: the placement skips an absent bone), the placed
 *   colliders.
 */
export function prepareColliders(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieCurlChainUntilContact.ICollider[] {
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieCurlChainUntilContact.ICollider[] =>
    place(bones).flatMap(
      (
        p: IAutoMovieMotionHumanColliders.IPlaced,
      ): IAutoMovieCurlChainUntilContact.ICollider[] =>
        p.shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({
            shape,
            frame: { position: p.pose.position, rotation: p.pose.rotation },
          }),
        ),
    );
}
