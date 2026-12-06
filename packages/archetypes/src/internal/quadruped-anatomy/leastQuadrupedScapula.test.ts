import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";
import { leastQuadrupedScapula } from "./leastQuadrupedScapula";

describe("leastQuadrupedScapula", (): void => {
  const joint = { pivot: { x: 0, y: 1, z: 0 }, glenoid: { x: 0, y: 0, z: 0 } };
  const reach = { minimum: 0.5, maximum: 2 };
  const goal = { x: 0, y: -2, z: 1.5 };

  test("leaves the blade at rest when the rest joint reaches", (): void => {
    assert.equal(leastQuadrupedScapula(joint, goal, reach, -1, 0), 0);
  });

  test("turns only until the joint meets the reach less the margin", (): void => {
    for (const margin of [0, 1e-3]) {
      const angle: number = leastQuadrupedScapula(joint, goal, reach, -0.5, margin, 180);
      const moved = glenoidQuadrupedScapula(joint, angle);
      const distance: number = Math.hypot(goal.y - moved.y + 0.5, goal.z - moved.z);
      assert.ok(Math.abs(distance - (2 - margin)) < 1e-12, `${margin}`);
      // A smaller turn leaves the joint out of reach.
      const short = glenoidQuadrupedScapula(joint, angle * (1 - 1e-6));
      assert.ok(Math.hypot(goal.y - short.y + 0.5, goal.z - short.z) > 2 - margin);
    }
  });

  test("clamps the turn to half the range", (): void => {
    assert.equal(leastQuadrupedScapula(joint, goal, reach, -0.45, 0, 2), -Math.PI / 180);
  });
});
