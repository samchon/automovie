import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { pose } from "./pose";

test("sets both sides alike from one shape, with fists", () => {
  const p = pose(-90, 5, { leg: [10, 15, -5], knee: 70, arm: [100, 80, 0], elbow: 90, neck: -30 });
  assert.equal(p.pitch, -90);
  assert.equal(p.roll, 5);
  for (const [left, right] of [
    ["leftUpperLeg", "rightUpperLeg"],
    ["leftLowerLeg", "rightLowerLeg"],
    ["leftUpperArm", "rightUpperArm"],
    ["leftLowerArm", "rightLowerArm"],
    ["leftIndexProximal", "rightIndexProximal"],
  ] as const)
    assert.deepEqual(p.joints[left], p.joints[right]);
  assert.deepEqual(p.joints.leftUpperLeg, [10, 15, -5]);
  assert.deepEqual(p.joints.leftLowerLeg, [70, 0, 0]);
  assert.deepEqual(p.joints.leftLowerArm, [90, 0, 0]);
  assert.deepEqual(p.joints.neck, [-30, 0, 0]);
  // A fist closes the fingers.
  assert.ok((p.joints.leftIndexProximal?.[0] ?? 0) > 0);
});
