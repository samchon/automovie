import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAgent } from "./IAgent";
import { pathOf } from "./pathOf";

function walker(goal: IAgent["goal"]): IAgent {
  return { at: { x: 0, y: 0, z: 0 }, goal, radius: 0.3, speed: 1, start: 0 };
}

describe("pathOf", () => {
  test("measures the arc and unit direction of each leg", () => {
    const path = pathOf(walker([{ x: 3, y: 0, z: 4 }, { x: 3, y: 0, z: 10 }]));
    assert.equal(path.length, 11);
    assert.deepEqual(
      path.segments.map((segment) => [segment.start, segment.length, segment.dx, segment.dz]),
      [
        [0, 5, 0.6, 0.8],
        [5, 6, 0, 1],
      ],
    );
    assert.equal(path.stretches.length, 2);
  });

  test("keeps a repeated waypoint as a zero leg but no stretch", () => {
    const path = pathOf(walker([{ x: 2, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 2, y: 0, z: 3 }]));
    assert.equal(path.segments.length, 3);
    assert.deepEqual([path.segments[1]!.dx, path.segments[1]!.dz, path.segments[1]!.length], [0, 0, 0]);
    assert.equal(path.stretches.length, 2);
  });

  test("locates an arc distance on its leg, an exact corner on the leg before it", () => {
    const path = pathOf(walker([{ x: 3, y: 0, z: 4 }, { x: 3, y: 0, z: 10 }]));
    assert.equal(path.locate(2), 0);
    assert.equal(path.locate(5), 0);
    assert.equal(path.locate(7), 1);
  });
});
