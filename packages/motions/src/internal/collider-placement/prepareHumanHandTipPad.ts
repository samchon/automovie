import {
  AutoMovieCoreBoneIndex,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacement } from "./prepareHumanColliderPlacement";

/**
 * A digit pad's point: the support of the digit's collider along the pad's
 * outward normal (`physicalShapeSurfaceAnchor`), the shape that reaches
 * farthest along it where the bone carries more than one; the surface table's
 * point where the bone carries no collider.
 * @param body The body.
 * @param bone The digit bone the pad rides.
 * @returns The reader of the pad's point, world metres, at the posed hand's
 * bones and the pad's surface frame on the posed bone, world metres.
 */
export function prepareHumanHandTipPad(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (
  bones: IAutoMovieResolvedBones,
  placed: Pick<IAutoMovieHumanoidSurfaces.IPlaceResult, "point" | "normal">,
) => IAutoMovieVector3 {
  const rides: number = AutoMovieCoreBoneIndex[bone];
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanColliderPlacement(body);
  // The support readers of the shapes of the bone's segments, in their order.
  const anchors: readonly ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeSurfaceAnchor
  >[] = body.colliders.segments.flatMap(
    (segment): ReturnType<
      typeof AutoMovieCorePhysics.preparePhysicalShapeSurfaceAnchor
    >[] =>
      segment.bone !== bone
        ? []
        : segment.shapes.map((shape) =>
            AutoMovieCorePhysics.preparePhysicalShapeSurfaceAnchor(shape),
          ),
  );
  return (
    bones: IAutoMovieResolvedBones,
    placed: Pick<IAutoMovieHumanoidSurfaces.IPlaceResult, "point" | "normal">,
  ): IAutoMovieVector3 => {
    let best: IAutoMovieVector3 = placed.point;
    let reach: number = -Infinity;
    const only: (IAutoMovieResolvedBone | undefined)[] = [];
    only[rides] = bones[rides];
    let next: number = 0;
    for (const collider of place(only)) {
      if (collider.bone !== bone) continue;
      const outward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(collider.pose.rotation),
        placed.normal,
      );
      for (let i: number = 0; i < collider.shapes.length; ++i) {
        const anchor: IAutoMovieVector3 = anchors[next++]!(
          collider.pose,
          outward,
        ).point;
        const along: number = AutoMovieCoreVector3.dot(anchor, placed.normal);
        if (along > reach) {
          reach = along;
          best = anchor;
        }
      }
    }
    return best;
  };
}
