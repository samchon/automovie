import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchEffectorAxis } from "../../internal/touch-placement/prepareHumanTouchEffectorAxis";
import { prepareHumanTouchEffectorPoint } from "../touch-placement/prepareHumanTouchEffectorPoint";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * Place the implied phone beyond the palm-facing support of the laid hand.
 * The phone row supplies its own reach beyond that plane. A posed finger
 * can extend past the palm socket into the space the tool needs.
 * Resolve the acting hand in the row's form once and keep the same local
 * contact directions when extending the implied tool.
 */
export function handToFacePhone(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
): IAutoMovieMotionHumanTouchEffector.IEffector {
  const wrist: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  const joints: IAutoMovieJointPose[] = Object.entries(
    HumanHandShape(side, effector.shape),
  ).map(
    ([bone, angles]): IAutoMovieJointPose => ({
      bone: bone as AutoMovieHumanoidBone,
      flexion: angles![0],
      abduction: angles![1],
      twist: angles![2],
    }),
  );
  // The hand's own bone first; a joint names each bone once.
  const requested: AutoMovieHumanoidBone[] = [
    wrist,
    ...joints
      .map((joint: IAutoMovieJointPose): AutoMovieHumanoidBone => joint.bone)
      .filter((bone: AutoMovieHumanoidBone): boolean => bone !== wrist),
  ];
  const bones = preparePoseBones(
    body,
    requested,
  )({ skeleton: body.skeleton.id, root: null, joints });
  const palm: IAutoMovieVector3 = prepareHumanTouchEffectorPoint(
    body,
    side,
    {
      ...effector,
      tool: undefined,
    },
  )(bones);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bones[AutoMovieEngineBoneIndex[wrist]]!.worldRotation,
    prepareHumanTouchEffectorAxis(side)("palm"),
  );
  let extension: number = 0;
  for (const part of prepareHumanColliderPlacement(body)(bones))
    for (const shape of part.shapes) {
      const support: IAutoMovieVector3 =
        AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape)(
          part.pose,
          normal,
        );
      extension = Math.max(
        extension,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(support, palm),
          normal,
        ),
      );
    }
  const reach: number = (effector.tool?.palm ?? 0) * body.measure.hand;
  return {
    ...effector,
    tool: { ...effector.tool, palm: (reach + extension) / body.measure.hand },
  };
}
