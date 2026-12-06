import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareTippedHumanBalance } from "./prepareTippedHumanBalance";

const context = motionActionContext(motionHumanBody("m-average"), {});
const tip = prepareTippedHumanBalance(context);
const posture = { root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: { spine: [2, 0, 1] as const }, limbs: {} };

test("splits the counter-tilt equally between spine and chest on top of what they hold", () => {
  const ahead = tip(posture, { x: 0, y: 0, z: 0.01 });
  const spine = ahead.joints.spine!;
  const chest = ahead.joints.chest!;
  assert.ok(nclose(spine[0] - 2, chest[0], 1e-12));
  assert.ok(chest[0] > 0);
  assert.equal(spine[2], 1);
});

test("bends sideways for a lateral shift, the sign following the side, and keeps the shift's frame", () => {
  const left = tip(posture, { x: 0.01, y: 0, z: 0 });
  const right = tip(posture, { x: -0.01, y: 0, z: 0 });
  assert.ok(nclose(left.joints.chest![1], -right.joints.chest![1], 1e-12));
  assert.ok(nclose(left.joints.chest![0], 0, 1e-12));
  // At yaw 90 the body's ahead is world +X.
  const turned = tip({ ...posture, yaw: 90 }, { x: 0.01, y: 0, z: 0 });
  assert.ok(nclose(turned.joints.chest![0], tip(posture, { x: 0, y: 0, z: 0.01 }).joints.chest![0], 1e-12));
});
