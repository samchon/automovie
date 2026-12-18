import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreDefaultHumanoidRom,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanQuantitySettled } from "../../seeded-variation/IHumanQuantitySettled";
import { settleHumanNumber } from "../../seeded-variation/settleHumanNumber";
import type { SupportJointAngles } from "./SupportJointAngles";

/**
 * Settle the clinical angles a posture states, leaving the others unstated.
 *
 * A share of a joint's range is taken of the performer's own joint, or of the
 * population range where the body declares none.
 */
export function settleSupportJoints(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  joints: IAutoMovieMotionHumanPose.IBodyShape["joints"],
): IAutoMovieResult<ISettledSupportJoints, IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = [];
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const settled: SupportJointAngles = {};
  for (const [name, stated] of Object.entries(joints)) {
    const bone: AutoMovieHumanoidBone = name as AutoMovieHumanoidBone;
    const angles: readonly (IAutoMovieMotionHumanPose.Angle | undefined)[] =
      "length" in stated
        ? stated
        : [stated.flexion, stated.abduction, stated.twist];
    const [flexion, abduction, twist] = angles.map(
      (
        angle: IAutoMovieMotionHumanPose.Angle | undefined,
        i: number,
      ): number | undefined => {
        if (angle === undefined) return undefined;
        const read: ReturnType<typeof settle> = settle(bone, AXES[i]!, angle);
        if (!read.success) {
          errors.push(...read.errors);
          return undefined;
        }
        uses.push(...read.value.uses);
        return read.value.value;
      },
    );
    settled[bone] = [flexion, abduction, twist];
  }
  return errors.length === 0
    ? { success: true, value: { joints: settled, uses } }
    : { success: false, value: null, errors };

  function settle(
    bone: AutoMovieHumanoidBone,
    member: (typeof AXES)[number],
    angle: IAutoMovieMotionHumanPose.Angle,
  ): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
    const path: string = `${axis}.${bone}.${member}`;
    if (
      typeof angle === "number" ||
      !("type" in angle) ||
      angle.type !== "jointRange"
    )
      return settleHumanNumber(context, path, angle);
    const constraint: IAutoMovieJointConstraint | undefined =
      context.body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ??
      AutoMovieCoreDefaultHumanoidRom[bone];
    const range: IAutoMovieAngleRange | null | undefined = constraint?.[member];
    if (range === null || range === undefined)
      return refuseHumanMotion(
        {
          kind: "parameter",
          axis: path,
          value: bone,
          performer: context.subject,
          reason: `the joint ${bone} has no range of ${member}`,
          fix: "share the range of an axis the joint moves on",
        },
        context.offset,
      );
    const share: ReturnType<typeof settleHumanNumber> = settleHumanNumber(
      context,
      `${path}.share`,
      angle.share,
    );
    if (!share.success) return share;
    const minimum: boolean =
      (angle.toward === "minimum") !== share.value.value < 0;
    return {
      ...share,
      value: {
        ...share.value,
        value:
          Math.abs(share.value.value) * (minimum ? range.min : range.max),
      },
    };
  }
}

/** The settled angles and what they were read from. */
interface ISettledSupportJoints {
  /** The stated angles, degrees. */
  joints: SupportJointAngles;

  /** What the plan reports. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/** A joint's clinical axes in the order a posture states them. */
const AXES = ["flexion", "abduction", "twist"] as const;
