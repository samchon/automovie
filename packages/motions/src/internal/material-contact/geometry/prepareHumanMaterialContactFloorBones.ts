import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMoviePhysicalShapeSurfaceAnchor,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IFloorBoneAnchor } from "./IFloorBoneAnchor";

/** Bind floor anchors to a caller's already resolved pose. */
export function prepareHumanMaterialContactFloorBones(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
): (
  bones: IAutoMovieResolvedBones,
  height: number,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  // Each shape's surface-anchor reader is prepared once with its segment.
  const placed: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<IFloorBoneAnchor[]>[] =
    prepareHumanCollidersPlaced(
      body,
      names,
      (segment: IAutoMovieMotionHumanColliders.ISegment): IFloorBoneAnchor[] =>
        segment.shapes.map(
          (shape: IAutoMovieMotionHumanColliders.ISegment["shapes"][number]) =>
            AutoMovieCorePhysics.preparePhysicalShapeSurfaceAnchor(shape),
        ),
    );
  const down: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    HUMAN_MATERIAL_CONTACT_NORMAL,
    -1,
  );
  return (bones, height) => {
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    for (const segment of placed(bones)) {
      const direction: IAutoMovieVector3 =
        AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(segment.pose.rotation),
          down,
        );
      for (const anchor of segment.prepared) {
        const {
          point,
        }: IAutoMoviePhysicalShapeSurfaceAnchor.IResult = anchor(
          segment.pose,
          direction,
        );
        const clearance: number = point.y - height;
        if (best === undefined || clearance < best.clearance)
          best = {
            bone: segment.bone,
            point: { ...point, y: 0 },
            normal: HUMAN_MATERIAL_CONTACT_NORMAL,
            clearance,
          };
      }
    }
    return best;
  };
}
