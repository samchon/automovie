import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAgent } from "./IAgent";
import { compare } from "./compare";

function agent(change: Partial<IAgent>): IAgent {
  return {
    at: { x: 0, y: 0, z: 0 },
    goal: [{ x: 5, y: 0, z: 5 }],
    radius: 0.3,
    speed: 1,
    start: 0,
    ...change,
  };
}

describe("compare", () => {
  test("orders agents by start position, then start time, speed, radius, herding and destination", () => {
    const ordered: IAgent[] = [
      agent({ at: { x: -1, y: 0, z: 9 } }),
      agent({ at: { x: 0, y: 0, z: -1 } }),
      agent({ start: -1 }),
      agent({ speed: 0.5 }),
      agent({ radius: 0.2 }),
      agent({}),
      agent({ herding: 0.5 }),
      agent({ herding: 0.5, goal: [{ x: 9, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }] }),
      agent({ herding: 0.5, goal: [{ x: 6, y: 0, z: 1 }] }),
    ];
    for (let i: number = 0; i + 1 < ordered.length; ++i)
      assert.ok(compare(ordered[i]!, ordered[i + 1]!) < 0 && compare(ordered[i + 1]!, ordered[i]!) > 0, `${i}`);
  });

  test("ties agents that differ only before their destination", () => {
    // Only the final goal takes part, so an intermediate waypoint does not order.
    const direct = agent({});
    const detour = agent({ goal: [{ x: -3, y: 0, z: 0 }, { x: 5, y: 0, z: 5 }] });
    assert.equal(compare(direct, detour), 0);
  });
});
