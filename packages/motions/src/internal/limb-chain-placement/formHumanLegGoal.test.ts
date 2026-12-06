import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formHumanLegGoal } from "./formHumanLegGoal";

describe("formHumanLegGoal", () => {
  const point = { x: 0.1, y: 0, z: 0.2 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const bend = { x: 0, y: 0, z: 1 };

  test("plants the foot only with a contact", () => {
    const contact = { x: 0, y: -0.08, z: 0.12 };
    assert.deepEqual(formHumanLegGoal(point, rotation, bend, contact), {
      point,
      rotation,
      bend,
      planted: true,
      contact,
    });
  });

  test("leaves a goal without a contact unplanted", () => {
    const goal = formHumanLegGoal(point, rotation, bend, undefined);
    assert.equal("planted" in goal, false);
    assert.equal("contact" in goal, false);
  });
});
