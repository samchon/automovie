import { nclose } from "@automovie/config";
import type {
  AutoMovieExpressionPreset,
  AutoMovieHumanoidBone,
  IAutoMovieBlendshapeChannel,
  IAutoMovieBone,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieLookAtBone,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieGeometryKinematicsOperations as Kinematics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigOperations as Rig,
} from "../index";
import { joint } from "../internal/test/engine/joint";
import { makePose } from "../internal/test/engine/makePose";

describe("Rig.prepareResolveLookAt", (): void => {
  const LOOK_AT: IAutoMovieLookAtBone = {
    type: "bone",
    horizontalInner: 20,
    horizontalOuter: 30,
    verticalDown: 25,
    verticalUp: 15,
  };

  const DEGREE: number = Math.PI / 180;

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
    return AutoMovieGeometryQuaternion.rotateVector(resolved.worldRotation, {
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
   * 7. Eyes that turn 25 degrees up and down and 35 aside hold a horizontal gaze
   *    and refuse a roll on their abduction.
   */
  test("pins how a bone gaze turns the eye joints: which channels move which eye, along which clinical axis and sign, by how much, and what is left on the expression", (): void => {
    const resolveGaze = Rig.prepareResolveLookAt(LOOK_AT);
    const resolve = Kinematics.prepareResolvePose(RIG);
    function resolveEyes(pose: IAutoMoviePose): IAutoMovieResolvedBone[] {
      const bones: IAutoMovieResolvedBone[] = resolve(pose);
      return ["leftEye", "rightEye"].map((name: string): IAutoMovieResolvedBone =>
        bones.find(({ bone }): boolean => bone === name)!);
    }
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
    assert.deepEqual(turns(left), {
      leftEye: [0, 30],
      rightEye: [0, 20],
    }, "look left turns");
    assert.ok(nclose(yaw(leftEyes[0]!), 30, 1e-9) && nclose(yaw(leftEyes[1]!), 20, 1e-9), "look left points both eyes to +X by their turns");

    // 2. look right at half intensity: left eye inward 10, right eye outward 15
    const right: IAutoMovieMotionSample = gaze("lookRight", 0.5);
    const rightEyes: IAutoMovieResolvedBone[] = resolveEyes(right.pose);
    assert.deepEqual(turns(right), {
      leftEye: [0, -10],
      rightEye: [0, -15],
    }, "look right turns");
    assert.ok(nclose(yaw(rightEyes[0]!), -10, 1e-9) &&
        nclose(yaw(rightEyes[1]!), -15, 1e-9), "look right points both eyes to −X");

    // 3. down and up
    const down: IAutoMovieMotionSample = gaze("lookDown", 1);
    const downEyes: IAutoMovieResolvedBone[] = resolveEyes(down.pose);
    const up: IAutoMovieMotionSample = gaze("lookUp", 1);
    const upEyes: IAutoMovieResolvedBone[] = resolveEyes(up.pose);
    assert.deepEqual([turns(down), turns(up)], [
        { leftEye: [25, 0], rightEye: [25, 0] },
        { leftEye: [-15, 0], rightEye: [-15, 0] },
      ], "look down and up turns");
    assert.ok(nclose(pitch(downEyes[0]!), -25, 1e-9) &&
        nclose(pitch(downEyes[1]!), -25, 1e-9) &&
        nclose(pitch(upEyes[0]!), 15, 1e-9) &&
        nclose(pitch(upEyes[1]!), 15, 1e-9), "look down points below, look up above");

    // 4. a listed channel overrides the preset; gaze leaves the expression
    const overridden: IAutoMovieMotionSample = gaze("lookLeft", 1, [
      { channel: "eyeLookOutLeft", weight: 0.5 },
      { channel: "jawOpen", weight: 0.3 },
    ]);
    assert.deepEqual(turns(overridden), {
      leftEye: [0, 15],
      rightEye: [0, 20],
    }, "override turns");
    assert.deepEqual(overridden.expression, {
      preset: "neutral",
      intensity: 1,
      blendshapes: [{ channel: "jawOpen", weight: 0.3 }],
    }, "gaze leaves the expression");

    // 5. adds to authored eye angles
    const authored: IAutoMovieMotionSample = resolveGaze({
      pose: makePose([joint("leftEye", { flexion: 5, abduction: 2 })]),
      expression: expression("lookDown", 1),
    });
    assert.deepEqual(authored.pose.joints.find(
        (j: IAutoMovieJointPose): boolean => j.bone === "leftEye",
      ), { bone: "leftEye", flexion: 30, abduction: 2, twist: null }, "authored eye angles carry the gaze");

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
    assert.deepEqual([
        Rig.prepareResolveLookAt(undefined)(plain) ===
          plain,
        Rig.prepareResolveLookAt({ type: "expression" })(
          plain,
        ) === plain,
        resolveGaze(silent) === silent,
        resolveGaze(happy) === happy,
      ], [true, true, true, true], "no bone gaze returns the sample itself");
    assert.deepEqual(gaze("lookLeft", 0).pose.joints, [], "a zero-weight gaze adds no eye joint");

    // 7. eyes that cannot roll hold a horizontal gaze and refuse a roll
    const person: IAutoMovieSkeleton = {
      ...RIG,
      bones: RIG.bones.map((bone: IAutoMovieBone): IAutoMovieBone =>
        bone.bone.endsWith("Eye")
          ? {
              ...bone,
              constraint: {
                flexion: { min: -25, max: 25 },
                abduction: null,
                twist: { min: -35, max: 35 },
              },
            }
          : bone,
      ),
    };
    const admitted = Rig.validatePose(left.pose, person);
    const rolled = Rig.validatePose(
      makePose([joint("leftEye", { abduction: 5 })]),
      person,
    );
    assert.deepEqual([
        admitted.success
          ? (admitted.warnings?.length ?? 0)
          : admitted.errors.length,
        rolled.success
          ? (rolled.warnings?.length ?? 0) > 0
          : rolled.errors.length > 0,
      ], [0, true], "the range admits the gaze and refuses an eye roll");
  });
});
