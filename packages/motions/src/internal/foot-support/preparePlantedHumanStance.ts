import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import type { IHold } from "../reach-placement/prepare-human-limb-beneath/IHold";
import { prepareHumanLimbHolds } from "../reach-placement/prepareHumanLimbHolds";
import { goal } from "./goal";

/** Preserve authored feet or recover only the missing bearing goals. */
export function preparePlantedHumanStance(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanBody = context.body;
  const leftPlanted: boolean = context.entry.feet.left.planted;
  const rightPlanted: boolean = context.entry.feet.right.planted;
  const leftHolds: readonly IHold[] = leftPlanted
    ? []
    : prepareHumanLimbHolds(context, "leftLeg");
  const rightHolds: readonly IHold[] = rightPlanted
    ? []
    : prepareHumanLimbHolds(context, "rightLeg");
  const entry: IAutoMovieMotionHumanPosture["limbs"] =
    (context.beneath?.length ?? 0) === 0 ? context.entry.posture.limbs : {};
  const left: ReturnType<typeof prepareDirectPostureBones> | undefined =
    leftPlanted || leftHolds.length !== 0
      ? prepareDirectPostureBones(body, ["leftFoot", "leftLowerLeg"])
      : undefined;
  const right: ReturnType<typeof prepareDirectPostureBones> | undefined =
    rightPlanted || rightHolds.length !== 0
      ? prepareDirectPostureBones(body, ["rightFoot", "rightLowerLeg"])
      : undefined;
  const both: ReturnType<typeof prepareDirectPostureBones> | undefined =
    left === undefined || right === undefined
      ? undefined
      : prepareDirectPostureBones(body, [
          "leftFoot",
          "leftLowerLeg",
          "rightFoot",
          "rightLowerLeg",
        ]);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    // A planted anchor survives root movement. A support track only decides
    // whether a missing anchor is needed, so it requires no target reader.
    const leftAnchor: IAutoMovieHumanLimbGoal | undefined =
      posture.limbs.leftLeg ?? (leftPlanted ? entry.leftLeg : undefined);
    const rightAnchor: IAutoMovieHumanLimbGoal | undefined =
      posture.limbs.rightLeg ?? (rightPlanted ? entry.rightLeg : undefined);
    const needLeft: boolean = !leftAnchor?.planted &&
      (leftPlanted || leftHolds.some((hold: IHold): boolean => hold.held(t)));
    const needRight: boolean = !rightAnchor?.planted &&
      (rightPlanted || rightHolds.some((hold: IHold): boolean => hold.held(t)));
    const frames: IAutoMovieResolvedBones | undefined =
      needLeft
        ? (needRight ? both! : left!)(posture)
        : needRight
          ? right!(posture)
          : undefined;
    // Turning a planted world goal remains inadmissible even when no foot
    // needs reconstruction. Two preserved anchors bypass assembly as before.
    if (frames === undefined && posture.rotation !== undefined &&
        !(leftAnchor?.planted &&
          rightAnchor?.planted)) turnHumanPosture(posture);
    const leftLeg: IAutoMovieHumanLimbGoal | undefined = leftAnchor?.planted
      ? leftAnchor
      : needLeft
        ? goal(
            frames![AutoMovieCoreBoneIndex.leftFoot]!,
            frames![AutoMovieCoreBoneIndex.leftLowerLeg]!,
          )
        : undefined;
    const rightLeg: IAutoMovieHumanLimbGoal | undefined = rightAnchor?.planted
      ? rightAnchor
      : needRight
        ? goal(
            frames![AutoMovieCoreBoneIndex.rightFoot]!,
            frames![AutoMovieCoreBoneIndex.rightLowerLeg]!,
          )
        : undefined;
    return {
      ...posture,
      limbs: {
        ...(leftLeg === undefined ? {} : { leftLeg }),
        ...(rightLeg === undefined ? {} : { rightLeg }),
      },
    };
  };
}
