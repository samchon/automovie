import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Read the upper-arm center's lateral clearance from the posed working leg. */
export function prepareWardrobeFootOutboard(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shoulder: IAutoMovieVector3,
  outward: IAutoMovieVector3,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const thigh: AutoMovieHumanoidBone = `${side}UpperLeg`;
  const shank: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const requested: readonly AutoMovieHumanoidBone[] = [thigh, shank];
  const resolve = prepareResolveHumanPosture(body, requested);
  const read = preparePoseBones(body, requested);
  const lateral = AutoMovieEngineRigidTransform.prepareRelative({
    position: shoulder,
    rotation: AutoMovieEngineMath.rotationBetween(
      { x: 1, y: 0, z: 0 },
      outward,
    ),
  });
  const segments = body.colliders.segments.filter(
    (segment) => segment.bone === thigh || segment.bone === shank,
  );
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  return (posture): number => {
    let outside: number = 0;
    for (const { pose, prepared } of place(read(resolve(posture).pose))) {
      const frame: IAutoMovieRigidTransform = lateral(pose);
      for (const bounds of prepared)
        outside = Math.max(
          outside,
          bounds(frame).max.x + body.measure.upperArmRadius,
        );
    }
    return outside;
  };
}
