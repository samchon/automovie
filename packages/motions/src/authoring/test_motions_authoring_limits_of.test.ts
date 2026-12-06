import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";
import { AutoMovieMotionHumanLimits } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Pins the rig's clinical ranges and their default fallback.
 *
 * Scenarios:
 *
 * 1. The rig's constraint or the default table supplies each constrained bone.
 * 2. The forearm's abduction is locked and twist spans -90 to 90 degrees.
 * 3. The shoulder's twist follows its swing-twist gate.
 * 4. The unconstrained pelvis has no range.
 * 5. An explicit elbow constraint replaces the default on all three axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fallback, locked axes, swing-twist gate, free pelvis and override.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the ranges through the package export before and after a rig override.
 * @evidence contracts/development/testing.md#independent-expectations Reads the expected intervals from the stored rig and engine ROM table. The override states all three expected axes.
 */
export async function test_motions_authoring_limits_of(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const limits: IAutoMovieMotionHumanLimits =
    AutoMovieMotionHumanLimits.of(context);
  const constrained: AutoMovieHumanoidBone[] = [];
  for (const { bone, constraint } of body.skeleton.bones) {
    const own: IAutoMovieJointConstraint | null =
      constraint ?? AutoMovieEngineDefaultHumanoidRom[bone] ?? null;
    if (own === null) {
      TestValidator.equals(`${bone} is free`, limits.joints[bone], undefined);
      continue;
    }
    constrained.push(bone);
    TestValidator.equals(`${bone} clinical axes`, limits.joints[bone], {
      flexion: interval(own.flexion),
      abduction: interval(own.abduction),
      twist: interval(own.swingTwist?.twist ?? own.twist),
    });
  }
  TestValidator.equals(
    "only constrained bones are listed",
    Object.keys(limits.joints).sort(compareBoneNames),
    constrained.sort(compareBoneNames),
  );
  TestValidator.equals(
    "locked elbow abduction",
    limits.joints.leftLowerArm?.abduction,
    {
      minimum: 0,
      maximum: 0,
    },
  );
  TestValidator.equals("forearm twist", limits.joints.leftLowerArm?.twist, {
    minimum: -90,
    maximum: 90,
  });
  TestValidator.equals(
    "shoulder twist follows the gate",
    limits.joints.leftUpperArm?.twist,
    interval(AutoMovieEngineDefaultHumanoidRom.leftUpperArm!.swingTwist!.twist),
  );
  TestValidator.equals("free pelvis", limits.joints.hips, undefined);

  const narrowed: IAutoMovieMotionHumanBody = {
    ...body,
    skeleton: {
      ...body.skeleton,
      bones: body.skeleton.bones.map((bone: IAutoMovieBone): IAutoMovieBone =>
        bone.bone === "leftLowerArm"
          ? {
              ...bone,
              constraint: {
                flexion: { min: 0, max: 90 },
                abduction: null,
                twist: null,
              },
            }
          : bone,
      ),
    },
  };
  const overridden: IAutoMovieMotionHumanLimits = AutoMovieMotionHumanLimits.of(
    { ...context, body: narrowed },
  );
  TestValidator.equals(
    "the override replaces all clinical axes",
    overridden.joints.leftLowerArm,
    {
      flexion: { minimum: 0, maximum: 90 },
      abduction: { minimum: 0, maximum: 0 },
      twist: { minimum: 0, maximum: 0 },
    },
  );
}

/** Order canonical bone names lexicographically. */
function compareBoneNames(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A missing clinical axis is locked at zero. */
function interval(
  range: IAutoMovieAngleRange | null,
): IAutoMovieMotionHumanLimits.IRange {
  return { minimum: range?.min ?? 0, maximum: range?.max ?? 0 };
}
