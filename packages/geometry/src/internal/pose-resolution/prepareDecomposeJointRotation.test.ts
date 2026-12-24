import * as AutoMovieGeometryPoseResolutionOperations from "../../operations/AutoMovieGeometryPoseResolutionOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL_ARM_AXES } from "../test/pose/LEVEL_ARM_AXES";
import { LEVEL_ARM_FRAME } from "../test/pose/LEVEL_ARM_FRAME";
import { prepareDecomposeJointRotation } from "./prepareDecomposeJointRotation";

const prepareJointToQuaternion = AutoMovieGeometryPoseResolutionOperations.prepareJointToQuaternion;

const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9;

describe("prepareDecomposeJointRotation", (): void => {
  test("reads a pure flexion about the default axis back as flexion", (): void => {
    const angles = prepareDecomposeJointRotation()({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
    assert.ok(close(angles.flexion, 90) && close(angles.abduction, 0) && close(angles.twist, 0));
  });

  test("inverts the composition of in-range clinical angles", (): void => {
    const compose = prepareJointToQuaternion();
    const read = prepareDecomposeJointRotation();
    for (const joint of [
      { flexion: 30, abduction: -20, twist: 10 },
      { flexion: -45, abduction: 15, twist: -60 },
    ]) {
      const angles = read(compose(joint));
      assert.ok(close(angles.flexion, joint.flexion), `flexion ${angles.flexion}`);
      assert.ok(close(angles.abduction, joint.abduction), `abduction ${angles.abduction}`);
      assert.ok(close(angles.twist, joint.twist), `twist ${angles.twist}`);
    }
  });

  test("reads a quarter turn about +z on a limb that rests level as 180 degrees of clinical abduction", (): void => {
    const angles = prepareDecomposeJointRotation(LEVEL_ARM_AXES, LEVEL_ARM_FRAME)({
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
    assert.ok(close(angles.flexion, 0) && close(angles.abduction, 180) && close(angles.twist, 0));
  });

  test("refuses a degenerate basis when prepared", (): void => {
    assert.throws((): unknown =>
      prepareDecomposeJointRotation({
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 1, y: 0, z: 0 },
        twist: { x: 0, y: 1, z: 0 },
      }),
    /decomposeJointRotation axes/);
  });
});
