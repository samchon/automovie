import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineDefaultHumanoidRom } from "../../rom/AutoMovieEngineDefaultHumanoidRom";

import { readJointRomConstraint } from "./readJointRomConstraint";

void test("borrows the override or the exact default joint record", () => {
  const override: IAutoMovieJointConstraint = {
    flexion: { min: -12, max: 48 },
    abduction: null,
    twist: null,
  };
  assert.equal(readJointRomConstraint("leftUpperArm", override), override);
  assert.equal(
    AutoMovieEngineKinematics.getConstraint("rightUpperArm", null),
    AutoMovieEngineDefaultHumanoidRom.rightUpperArm,
  );
  assert.equal(readJointRomConstraint("hips", null), null);
  assert.equal(readJointRomConstraint("hips", override), override);
});

void test("distinguishes fixed hinge axes from the bilateral shoulder and hip cones", () => {
  const elbow = readJointRomConstraint("leftLowerArm", null)!;
  const knee = readJointRomConstraint("rightLowerLeg", null)!;
  assert.deepEqual(elbow.flexion, { min: 0, max: 150 });
  assert.equal(elbow.abduction, null);
  assert.deepEqual(knee.flexion, { min: 0, max: 150 });
  assert.equal(knee.abduction, null);
  assert.equal(knee.twist, null);
  assert.equal(readJointRomConstraint("leftUpperArm", null)?.swingDeg, 180);
  assert.equal(readJointRomConstraint("rightUpperArm", null)?.swingDeg, 180);
  assert.equal(readJointRomConstraint("leftUpperLeg", null)?.swingDeg, 120);
  assert.equal(readJointRomConstraint("rightUpperLeg", null)?.swingDeg, 120);
  assert.equal(AutoMovieEngineKinematics.swingConeAngle(180, 0), 180);
  assert.equal(AutoMovieEngineKinematics.swingConeAngle(180, 180), 180);
  assert.ok(Math.abs(AutoMovieEngineKinematics.swingConeAngle(120, 0) - 120) < 1e-9);
  assert.ok(AutoMovieEngineKinematics.swingConeAngle(120, 45) > 120);
});
