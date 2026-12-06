import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { planAgent } from "./planAgent";

describe("planAgent", () => {
  const base = { at: { x: 0, y: 0, z: 0 }, radius: 0.3, speed: 1.2, start: 0.5, herding: 0.2 };

  test("wraps a single goal point into a one-waypoint path", () => {
    assert.deepEqual(planAgent({ ...base, goal: { x: 3, y: 0, z: 4 } }, 0), {
      ...base,
      goal: [{ x: 3, y: 0, z: 4 }],
    });
  });

  test("keeps a waypoint path in order and owns a fresh array", () => {
    const path = [{ x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 5 }];
    const planned = planAgent({ ...base, goal: path }, 0);
    assert.deepEqual(planned.goal, path);
    assert.notEqual(planned.goal, path);
  });

  test("refuses an empty path, naming the agent", () => {
    assert.throws(() => planAgent({ ...base, goal: [] }, 7), /agent 7 has no goal/);
  });
});
