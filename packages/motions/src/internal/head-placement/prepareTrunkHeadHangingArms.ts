import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import { prepareClearedHumanArm } from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareAuthoredHumanTrunkPose } from "../trunk-pose/prepareAuthoredHumanTrunkPose";
import type { IHangingArm } from "./IHangingArm";

/**
 * Keep an unoccupied arm's hanging attitude as the shoulder moves: an arm that
 * holds nothing at the entry and that the act does not move (`occupied`).
 */
export function prepareTrunkHeadHangingArms(
  context: IAutoMovieMotionHumanActionContext,
  occupied: readonly AutoMovieHumanSide[] = [],
): (
  before: IAutoMovieMotionHumanPosture,
  after: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const arms: readonly IHangingArm[] = sides.flatMap(
    (side: AutoMovieHumanSide): readonly IHangingArm[] => {
      if (context.entry.holds[side] !== undefined || occupied.includes(side))
        return [];
      const bone: AutoMovieHumanoidBone = `${side}UpperArm`;
      const index: number = AutoMovieCoreBoneIndex[bone];
      const record: IAutoMovieBone | undefined = body.bones[index];
      if (record === undefined || record.parent === null) return [];
      const restInverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
        record.rest.rotation,
      );
      return [
        {
          side,
          bone,
          index,
          parent: record.parent,
          restInverse,
          decompose: AutoMovieCoreKinematics.prepareDecomposeJointRotation(
            body.poseResolution.jointAxes[bone],
            AutoMovieCoreHumanoidRestFrame[bone],
            {
              bone,
              constraint: AutoMovieCoreKinematics.getConstraint(
                bone,
                record.constraint,
              ),
            },
          ),
          angles: prepareHumanArmAnglesAngles(side),
          clear: prepareClearedHumanArm(body, side)(0),
        },
      ];
    },
  );
  const beforeBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    arms.map(({ bone }: IHangingArm): AutoMovieHumanoidBone => bone),
  );
  const afterBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    arms.map(({ parent }: IHangingArm): AutoMovieHumanoidBone => parent),
  );
  return (before, after): IAutoMovieMotionHumanPosture => {
    if (before === after) return after;
    const free: readonly IHangingArm[] = arms.filter((
      { side }: IHangingArm,
    ): boolean =>
      before.limbs[`${side}Arm`] === undefined && after.limbs[`${side}Arm`] === undefined,
    );
    if (free.length === 0) return after;
    const entry: IAutoMovieResolvedBones = beforeBones(
      authored(before, before.joints),
    );
    const shown: IAutoMovieResolvedBones = afterBones(
      authored(after, after.joints),
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...after.joints };
    for (const { bone, index, parent, restInverse, decompose } of free) {
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(
          restInverse,
          AutoMovieCoreQuaternion.inverse(
            shown[AutoMovieCoreBoneIndex[parent]]!.worldRotation,
          ),
        ),
        entry[index]!.worldRotation,
      );
      const angles: IAutoMovieResolvedJointAngles = decompose(rotation);
      joints[bone] = [angles.flexion, angles.abduction, angles.twist];
    }
    // Resolve the planted legs before checking where the freely carried
    // forearms, hands and digits lie beside them.
    const posed: IAutoMoviePose = assemble({ ...after, joints }).pose;
    for (const { side, bone, angles, clear } of free) {
      const arm: IAutoMovieMotionHumanArmClearance.IArm = clear(
        posed,
        angles(posed),
      );
      joints[bone] = arm.upper;
      joints[`${side}LowerArm`] = arm.lower;
    }
    return { ...after, joints };
  };
}
