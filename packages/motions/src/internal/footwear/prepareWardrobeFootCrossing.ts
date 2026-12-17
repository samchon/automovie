import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import type { IWardrobeFootCrossing } from "./prepare-wardrobe-foot-crossing/IWardrobeFootCrossing";

/** Bind both legs under the crossing path and the trunk beside it. */
export function prepareWardrobeFootCrossing(
  context: IAutoMovieMotionHumanActionContext<object>,
  hand: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IWardrobeFootCrossing {
  const { body }: IAutoMovieMotionHumanActionContext<object> = context;
  const thigh: AutoMovieHumanoidBone = `${hand}UpperLeg`;
  const shank: AutoMovieHumanoidBone = `${hand}LowerLeg`;
  const other: AutoMovieHumanSide = hand === "left" ? "right" : "left";
  const workingShoulder = preparePickUpPostureShoulder(context, hand);
  const oppositeShoulder = preparePickUpPostureShoulder(context, other);
  const trunk: readonly AutoMovieHumanoidBone[] = ["hips", "spine", "chest"];
  const legs: readonly AutoMovieHumanoidBone[] = [
    thigh,
    shank,
    `${other}UpperLeg`,
    `${other}LowerLeg`,
  ];
  const obstacles: readonly AutoMovieHumanoidBone[] = [...legs, ...trunk];
  const segments = body.colliders.segments.filter(({ bone }) =>
    obstacles.some((part) => part === bone),
  );
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieCorePhysics.preparePhysicalShapeBounds),
  );
  const resolve = prepareResolveHumanPosture(body, obstacles);
  const read = preparePoseBones(body, obstacles);
  const index: number = AutoMovieCoreBoneIndex[thigh];
  return (posture): IWardrobeFootCrossing => {
    const bones: IAutoMovieResolvedBones = read(resolve(posture).pose);
    const shoulderLine: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      workingShoulder(posture),
      oppositeShoulder(posture),
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize({
      ...shoulderLine,
      y: 0,
    });
    const frame = AutoMovieCoreRigidTransform.prepareRelative({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieCoreMath.rotationBetween({ x: 1, y: 0, z: 0 }, axis),
    });
    let top: number = bones[index]!.worldPosition.y;
    let outside: number = AutoMovieCoreVector3.dot(
      bones[index]!.worldPosition,
      axis,
    );
    for (const { bone, pose, prepared } of place(bones)) {
      const lateral: IAutoMovieRigidTransform = frame(pose);
      for (const bounds of prepared) {
        outside = Math.max(outside, bounds(lateral).max.x);
        if (legs.some((leg: AutoMovieHumanoidBone): boolean => bone === leg))
          top = Math.max(top, bounds(pose).max.y);
      }
    }
    return { top, outside, axis };
  };
}
