import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStuntFallBlend } from "./prepareStuntFallBlend";

const FROM: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 1, z: 0 },
  yaw: 350,
  pitch: 0,
  roll: 0,
  joints: { spine: [0, 0, 0] },
  limbs: {},
};
const TO: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 1 },
  yaw: 10,
  pitch: -80,
  roll: 0,
  joints: { spine: [60, 0, 0] },
  limbs: {},
};

test("blends root, angles and joints by weight alone", () => {
  const at = prepareStuntFallBlend(FROM, TO);
  const quarter: IAutoMovieMotionHumanPosture = at(0.25);
  assert.deepEqual(quarter.root, { x: 0, y: 0.75, z: 0.25 });
  assert.equal(quarter.yaw, 355);
  assert.equal(quarter.pitch, -20);
  assert.equal(quarter.joints.spine![0], 15);
});

test("takes the joints from a given joint blend", () => {
  const at = prepareStuntFallBlend(FROM, TO, (weight: number) => ({ neck: [weight, 0, 0] }));
  assert.deepEqual(at(0.4).joints, { neck: [0.4, 0, 0] });
});
