import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IJumpPushPhase } from "./IJumpPushPhase";
import { prepareJumpPushArm } from "./prepareJumpPushArm";

function phase(ratio: number, carry: number): IJumpPushPhase {
  return { time: 0, root: { x: 0, y: 1, z: 0 }, ratio, carry, yaw: 0, pelvis: [0, 0, 0] };
}

test("swings the shoulder from its entry to the 60 degree take-off flexion", () => {
  // Ashby and Heegaard 2002: the take-off swing reaches 60 degrees.
  const arm = prepareJumpPushArm(-15, 0, undefined, 0);
  assert.equal(arm.arm(phase(0, 0)), -15);
  assert.equal(arm.arm(phase(0.5, 0)), 22.5);
  assert.equal(arm.arm(phase(1, 0)), 60);
  // An entered rate carries through its own coefficient.
  assert.equal(prepareJumpPushArm(-15, 40, undefined, 0).arm(phase(0, 0.25)), -5);
});

test("fades the elbow's gap from the relaxed 12 degrees plus a third of the shoulder", () => {
  // At 30 degrees of shoulder the rule is 12 + 10 = 22; a 40 degree elbow is 18 over.
  const arm = prepareJumpPushArm(30, 0, 40, 0);
  assert.equal(arm.elbow(phase(0, 0)), 18);
  assert.equal(arm.elbow(phase(0.5, 0)), 9);
  assert.equal(arm.elbow(phase(1, 0)), 0);
  // The gap's rate is the elbow's less a third of the shoulder's.
  assert.equal(prepareJumpPushArm(30, 30, 22, 25).elbow(phase(1, 0.1)), 1.5);
});

test("adds no elbow gap for an entry without an elbow", () => {
  const arm = prepareJumpPushArm(30, 90, undefined, 50);
  assert.equal(arm.elbow(phase(0, 0)), 0);
  assert.equal(arm.elbow(phase(0.3, 0.2)), 0);
});
