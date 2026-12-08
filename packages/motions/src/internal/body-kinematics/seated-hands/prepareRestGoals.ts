import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IArmrest } from "./IArmrest";
import { prepareArmrest as seatedHandsPrepareArmrest } from "./prepareArmrest";
import { prepareFlattened } from "./prepareFlattened";

/**
 * Write armrest goals from the exact hanging-origin map owned by the call.
 * Parameter body: The body.
 * Parameter rests: The armrests, world metres; at least one given.
 * Parameter yaw: The seat's heading, degrees.
 * Returns: From the posture, the ratio and the resolved bones, the posture
 * with the armrest goals of the hands that have one.
 */
export function prepareRestGoals(
  body: IAutoMovieMotionHumanBody,
  rests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  yaw: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  bones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanPosture {
  const armrests: IArmrest[] = [
    ...(rests.left === undefined
      ? []
      : [
          {
            side: "left" as const,
            hand: AutoMovieEngineBoneIndex.leftHand,
            goal: seatedHandsPrepareArmrest(body, "left", rests.left, yaw),
          },
        ]),
    ...(rests.right === undefined
      ? []
      : [
          {
            side: "right" as const,
            hand: AutoMovieEngineBoneIndex.rightHand,
            goal: seatedHandsPrepareArmrest(body, "right", rests.right, yaw),
          },
        ]),
  ];
  const flatten: ReturnType<typeof prepareFlattened> = prepareFlattened(
    body,
    armrests.map(({ side }: IArmrest): AutoMovieHumanSide => side),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanPosture => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...posture.limbs,
    };
    const s: number = Math.min(1, ratio);
    for (const { side, hand, goal: armrest } of armrests) {
      const at: IAutoMovieHumanLimbGoal = armrest(posture);
      const wrist: IAutoMovieResolvedBone = bones[hand]!;
      const placed: IAutoMovieHumanLimbGoal =
        s >= 1
          ? at
          : {
              point: AutoMovieEngineVector3.prepareLerp(
                wrist.worldPosition,
                at.point,
              )(s),
              rotation: AutoMovieEngineQuaternion.prepareSlerp(
                wrist.worldRotation,
                at.rotation!,
              )(s),
              bend: at.bend,
            };
      if (side === "left") limbs.leftArm = placed;
      else limbs.rightArm = placed;
    }
    return flatten({ ...posture, limbs }, s);
  };
}
