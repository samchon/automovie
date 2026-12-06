import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
  AutoMovieEngineValidation,
} from "@automovie/engine";
import {
  AutoMovieExpressionPreset,
  AutoMovieHumanoidBone,
  IAutoMovieBlendshapeChannel,
  IAutoMovieBone,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
  type IAutoMovieLookAtBone,
  type IAutoMovieMotionSample,
  type IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { joint } from "../../../../tooling/test-runner/src/support/engine/joint";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

const LOOK_AT: IAutoMovieLookAtBone = {
  type: "bone",
  horizontalInner: 20,
  horizontalOuter: 30,
  verticalDown: 25,
  verticalUp: 15,
};

const DEGREE: number = Math.PI / 180;

/**
 * Pins how a bone gaze turns the eye joints: which channels move which eye,
 * along which clinical axis and sign, by how much, and what is left on the
 * expression.
 *
 * The rig is synthetic: a head with two eye bones at identity rest, declaring
 * no axes, so the default basis applies (flexion about X, twist about Y) and
 * each eye looks along +Z. The ranges are test inputs.
 *
 * Scenarios:
 *
 * 1. `lookLeft` at full intensity turns the left eye 30 degrees outward and the
 *    right eye 20 degrees inward, both toward +X, the model's left.
 * 2. `lookRight` at half intensity turns the left eye 10 degrees inward and the
 *    right eye 15 degrees outward, both toward −X.
 * 3. `lookDown` turns both eyes 25 degrees down (−Y), `lookUp` 15 up.
 * 4. A listed `eyeLookOutLeft` 0.5 replaces the preset's left-eye weight while the
 *    right eye keeps it; the gaze preset becomes `neutral`, the eye channels
 *    leave the list and `jawOpen` stays.
 * 5. A gaze adds to the angles the pose authors on an eye and keeps its abduction.
 * 6. The sample is returned unchanged for no lookAt, an expression lookAt, a null
 *    expression and an expression without gaze; a zero-weight gaze adds no eye
 *    joint.
 * 7. The default range of motion admits a horizontal gaze on the eyes' twist and
 *    refuses an eye roll on their abduction.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers per-eye horizontal and vertical gaze, intensity, overrides, expression ownership, bypass and default ROM.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareResolveLookAt's reader on a synthetic eye rig and tests the resulting clinical joints and resolved directions. It also checks expression preservation and the validator's gaze/roll decisions.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's asymmetric bounds and authored intensities fix the independent eye angles. Cardinal axes establish movement signs. A channel override replaces its own weight only, while a bypass returns the original sample.
 */
export function test_engine_kinematics_resolve_look_at(): void {
  const resolveGaze = AutoMovieEngineKinematics.prepareResolveLookAt(LOOK_AT);
  const resolveEyes = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    RIG,
  ).prepareBones(["leftEye", "rightEye"]).resolve;
  function gaze(
    preset: AutoMovieExpressionPreset,
    intensity: number,
    blendshapes: IAutoMovieBlendshapeChannel[] | null = null,
  ): IAutoMovieMotionSample {
    return resolveGaze({
      pose: makePose([]),
      expression: expression(preset, intensity, blendshapes),
    });
  }

  // 1. look left: left eye outward 30, right eye inward 20, both to +X
  const left: IAutoMovieMotionSample = gaze("lookLeft", 1);
  const leftEyes: IAutoMovieResolvedBone[] = resolveEyes(left.pose);
  TestValidator.equals("look left turns", turns(left), {
    leftEye: [0, 30],
    rightEye: [0, 20],
  });
  TestValidator.predicate(
    "look left points both eyes to +X by their turns",
    nclose(yaw(leftEyes[0]!), 30, 1e-9) && nclose(yaw(leftEyes[1]!), 20, 1e-9),
  );

  // 2. look right at half intensity: left eye inward 10, right eye outward 15
  const right: IAutoMovieMotionSample = gaze("lookRight", 0.5);
  const rightEyes: IAutoMovieResolvedBone[] = resolveEyes(right.pose);
  TestValidator.equals("look right turns", turns(right), {
    leftEye: [0, -10],
    rightEye: [0, -15],
  });
  TestValidator.predicate(
    "look right points both eyes to −X",
    nclose(yaw(rightEyes[0]!), -10, 1e-9) &&
      nclose(yaw(rightEyes[1]!), -15, 1e-9),
  );

  // 3. down and up
  const down: IAutoMovieMotionSample = gaze("lookDown", 1);
  const downEyes: IAutoMovieResolvedBone[] = resolveEyes(down.pose);
  const up: IAutoMovieMotionSample = gaze("lookUp", 1);
  const upEyes: IAutoMovieResolvedBone[] = resolveEyes(up.pose);
  TestValidator.equals(
    "look down and up turns",
    [turns(down), turns(up)],
    [
      { leftEye: [25, 0], rightEye: [25, 0] },
      { leftEye: [-15, 0], rightEye: [-15, 0] },
    ],
  );
  TestValidator.predicate(
    "look down points below, look up above",
    nclose(pitch(downEyes[0]!), -25, 1e-9) &&
      nclose(pitch(downEyes[1]!), -25, 1e-9) &&
      nclose(pitch(upEyes[0]!), 15, 1e-9) &&
      nclose(pitch(upEyes[1]!), 15, 1e-9),
  );

  // 4. a listed channel overrides the preset; gaze leaves the expression
  const overridden: IAutoMovieMotionSample = gaze("lookLeft", 1, [
    { channel: "eyeLookOutLeft", weight: 0.5 },
    { channel: "jawOpen", weight: 0.3 },
  ]);
  TestValidator.equals("override turns", turns(overridden), {
    leftEye: [0, 15],
    rightEye: [0, 20],
  });
  TestValidator.equals("gaze leaves the expression", overridden.expression, {
    preset: "neutral",
    intensity: 1,
    blendshapes: [{ channel: "jawOpen", weight: 0.3 }],
  });

  // 5. adds to authored eye angles
  const authored: IAutoMovieMotionSample = resolveGaze({
    pose: makePose([joint("leftEye", { flexion: 5, abduction: 2 })]),
    expression: expression("lookDown", 1),
  });
  TestValidator.equals(
    "authored eye angles carry the gaze",
    authored.pose.joints.find(
      (j: IAutoMovieJointPose): boolean => j.bone === "leftEye",
    ),
    { bone: "leftEye", flexion: 30, abduction: 2, twist: null },
  );

  // 6. identity returns and the zero-weight boundary
  const plain: IAutoMovieMotionSample = {
    pose: makePose([]),
    expression: expression("lookLeft", 1),
  };
  const happy: IAutoMovieMotionSample = {
    pose: makePose([]),
    expression: expression("happy", 1),
  };
  const silent: IAutoMovieMotionSample = {
    pose: makePose([]),
    expression: null,
  };
  TestValidator.equals(
    "no bone gaze returns the sample itself",
    [
      AutoMovieEngineKinematics.prepareResolveLookAt(undefined)(plain) ===
        plain,
      AutoMovieEngineKinematics.prepareResolveLookAt({ type: "expression" })(
        plain,
      ) === plain,
      resolveGaze(silent) === silent,
      resolveGaze(happy) === happy,
    ],
    [true, true, true, true],
  );
  TestValidator.equals(
    "a zero-weight gaze adds no eye joint",
    gaze("lookLeft", 0).pose.joints,
    [],
  );

  // 7. the default eye rows hold a horizontal gaze and refuse a roll
  const admitted = AutoMovieEngineValidation.validatePoseResult(left.pose, RIG);
  const rolled = AutoMovieEngineValidation.validatePoseResult(
    makePose([joint("leftEye", { abduction: 5 })]),
    RIG,
  );
  TestValidator.equals(
    "default ROM admits the gaze and refuses an eye roll",
    [
      admitted.success
        ? (admitted.warnings?.length ?? 0)
        : admitted.violations.length,
      rolled.success
        ? (rolled.warnings?.length ?? 0) > 0
        : rolled.violations.length > 0,
    ],
    [0, true],
  );
}

/** A head with two eyes at identity rest, declaring no axes. */
const RIG: IAutoMovieSkeleton = {
  id: "skeleton-1",
  bones: (
    [
      ["hips", null, { x: 0, y: 1, z: 0 }],
      ["head", "hips", { x: 0, y: 0.6, z: 0 }],
      ["leftEye", "head", { x: 0.03, y: 0.1, z: 0.05 }],
      ["rightEye", "head", { x: -0.03, y: 0.1, z: 0.05 }],
    ] as const
  ).map(
    ([bone, parent, translation]: readonly [
      AutoMovieHumanoidBone,
      AutoMovieHumanoidBone | null,
      IAutoMovieVector3,
    ]): IAutoMovieBone => ({
      bone,
      parent,
      rest: {
        translation,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    }),
  ),
};

function expression(
  preset: AutoMovieExpressionPreset,
  intensity: number,
  blendshapes: IAutoMovieBlendshapeChannel[] | null = null,
): IAutoMovieExpression {
  return { preset, intensity, blendshapes };
}

/** Each eye's `[flexion, twist]` in the resolved sample, `0` for null. */
function turns(
  sample: IAutoMovieMotionSample,
): Record<"leftEye" | "rightEye", [number, number]> {
  function of(bone: AutoMovieHumanoidBone): [number, number] {
    const found: IAutoMovieJointPose | undefined = sample.pose.joints.find(
      (j: IAutoMovieJointPose): boolean => j.bone === bone,
    );
    return [found?.flexion ?? 0, found?.twist ?? 0];
  }
  return { leftEye: of("leftEye"), rightEye: of("rightEye") };
}

/** The eye's world gaze direction, its rest +Z turned by the resolved pose. */
function look(resolved: IAutoMovieResolvedBone): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(resolved.worldRotation, {
    x: 0,
    y: 0,
    z: 1,
  });
}

/** Degrees the gaze turns toward +X from +Z. */
function yaw(eye: IAutoMovieResolvedBone): number {
  const v: IAutoMovieVector3 = look(eye);
  return Math.atan2(v.x, v.z) / DEGREE;
}

/** Degrees the gaze rises toward +Y from +Z. */
function pitch(eye: IAutoMovieResolvedBone): number {
  const v: IAutoMovieVector3 = look(eye);
  return Math.atan2(v.y, v.z) / DEGREE;
}
