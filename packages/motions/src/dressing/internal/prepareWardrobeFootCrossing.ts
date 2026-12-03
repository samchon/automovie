import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePickUpPostureShoulder } from "../../handling/internal/preparePickUpPostureShoulder";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Bind the supporting thigh and shank the crossing arm passes above. */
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
  const obstacles: readonly AutoMovieHumanoidBone[] = [thigh, shank, ...trunk];
  const segments = body.colliders.segments.filter(
    ({ bone }) => obstacles.some((part) => part === bone),
  );
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  const resolve = prepareResolveHumanPosture(body, obstacles);
  const read = preparePoseBones(body, obstacles);
  const index: number = AutoMovieEngineBoneIndex[thigh];
  return (posture): IWardrobeFootCrossing => {
    const bones: IAutoMovieResolvedBones = read(resolve(posture).pose);
    const shoulderLine: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      workingShoulder(posture),
      oppositeShoulder(posture),
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      ...shoulderLine,
      y: 0,
    });
    const frame = AutoMovieEngineRigidTransform.prepareRelative({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, axis),
    });
    let top: number = bones[index]!.worldPosition.y;
    let outside: number = AutoMovieEngineVector3.dot(
      bones[index]!.worldPosition,
      axis,
    );
    for (const { bone, pose, prepared } of place(bones)) {
      const lateral: IAutoMovieRigidTransform = frame(pose);
      for (const bounds of prepared) {
        outside = Math.max(outside, bounds(lateral).max.x);
        if (bone === thigh || bone === shank)
          top = Math.max(top, bounds(pose).max.y);
      }
    }
    return { top, outside, axis };
  };
}

interface IWardrobeFootCrossing {
  top: number;
  outside: number;
  axis: IAutoMovieVector3;
}
