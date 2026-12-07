import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const rides: number = AutoMovieEngineBoneIndex[bone];
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanColliderPlacement(body);
  // The support readers of the shapes of the bone's segments, in their order.
  const anchors: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
  >[] = body.colliders.segments.flatMap(
    (segment): ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
    >[] =>
      segment.bone !== bone
        ? []
        : segment.shapes.map((shape) =>
            AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(shape),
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
      const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(collider.pose.rotation),
        placed.normal,
      );
      for (let i: number = 0; i < collider.shapes.length; ++i) {
        const anchor: IAutoMovieVector3 = anchors[next++]!(
          collider.pose,
          outward,
        ).point;
        const along: number = AutoMovieEngineVector3.dot(anchor, placed.normal);
        if (along > reach) {
          reach = along;
          best = anchor;
        }
      }
    }
    return best;
  };
}
