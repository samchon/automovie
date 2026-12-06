import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAgent } from "./IAgent";
import { finalGoal } from "./finalGoal";

describe("finalGoal", () => {
  test("is the last waypoint of an agent's path", () => {
    const agent: IAgent = {
      at: { x: 0, y: 0, z: 0 },
      goal: [{ x: 1, y: 0, z: 0 }, { x: 4, y: 0, z: 2 }],
      radius: 0.3,
      speed: 1,
      start: 0,
    };
    assert.deepEqual(finalGoal(agent), { x: 4, y: 0, z: 2 });
  });
});
