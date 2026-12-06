import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { readJointRomConstraint } from "./readJointRomConstraint";

void test("borrows the override or the exact default joint record", () => {
  const override: IAutoMovieJointConstraint = {
    flexion: { min: -12, max: 48 },
    abduction: null,
    twist: null,
  };
  assert.equal(readJointRomConstraint("leftUpperArm", override), override);
  assert.equal(
    readJointRomConstraint("rightUpperArm", null),
    DEFAULT_HUMANOID_ROM.rightUpperArm,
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
});
