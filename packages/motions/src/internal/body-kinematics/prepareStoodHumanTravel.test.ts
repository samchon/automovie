import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { prepareStoodHumanTravel } from "./prepareStoodHumanTravel";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("enters the next action standing still on both feet planted on the ground, at the given posture", () => {
  const posture = context.entry.posture;
  const entry = prepareStoodHumanTravel(context)(posture);
  assert.equal(entry.posture, posture);
  assert.deepEqual(entry.base, { kind: "standing" });
  assert.deepEqual(entry.supports, [
    { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
    { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
  ]);
  for (const side of ["left", "right"] as const) {
    const foot = entry.feet[side];
    assert.equal(foot.planted, true);
    assert.deepEqual([foot.velocity, foot.acceleration, foot.spin], [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
    ]);
  }
  assert.deepEqual(entry.velocity.linear, { x: 0, y: 0, z: 0 });
  assert.ok(entry.feet.left.ankle.x > entry.feet.right.ankle.x);
});
