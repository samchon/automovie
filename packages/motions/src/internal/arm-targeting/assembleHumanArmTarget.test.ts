import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assembleHumanArmTarget } from "./assembleHumanArmTarget";

describe("assembleHumanArmTarget", () => {
  const wrist = { point: { x: 0.3, y: 1.1, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const bend = { x: 1, y: 0, z: 0 };
  const contact = { x: 0, y: 0, z: 0.09 };

  test("copies a declared contact so later edits of the shared one never move the goal", () => {
    const goal = assembleHumanArmTarget(wrist, bend, contact, true);
    assert.deepEqual(goal.contact, contact);
    assert.notEqual(goal.contact, contact);
  });

  test("omits the contact when the hand declares none", () => {
    assert.equal("contact" in assembleHumanArmTarget(wrist, bend, contact, false), false);
  });
});
