import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Read the forward support plane of the posed body along the footwear. */
export function prepareWardrobeFootFront(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture, forward: IAutoMovieVector3) => number {
  const parts: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
  ];
  const resolve = prepareResolveHumanPosture(body, parts);
  const read = preparePoseBones(body, parts);
  const place = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) =>
      parts.some((part) => part === bone),
    ),
    ({ shapes }) =>
      shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  return (posture, forward) => {
    const relative = AutoMovieEngineRigidTransform.prepareRelative({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineMath.rotationBetween(
        { x: 1, y: 0, z: 0 },
        forward,
      ),
    });
    let front: number = -Infinity;
    for (const { pose, prepared } of place(read(resolve(posture).pose))) {
      const frame = relative(pose);
      for (const bounds of prepared)
        front = Math.max(front, bounds(frame).max.x);
    }
    return front;
  };
}
