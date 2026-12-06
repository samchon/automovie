import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSteerCrowdNeighbours } from "./prepareSteerCrowdNeighbours";

/** Stack `[x, z, vx, vz]` per agent. */
function stacked(points: readonly (readonly [number, number])[]): number[] {
  return points.flatMap(([x, z]) => [x, z, 0, 0]);
}

describe("prepareSteerCrowdNeighbours", () => {
  test("finds every other agent within one cell side, in index order", () => {
    const points = [[0.5, 0.5], [1.4, 0.2], [-0.4, -0.4], [5, 5], [0.6, 1.9]] as const;
    const query = prepareSteerCrowdNeighbours(points.length)(stacked(points), 1);
    // Every agent within 1 m of another must be returned; agent 3 is far from all.
    for (let k: number = 0; k < points.length; ++k) {
      const found = query(k);
      assert.deepEqual(found, [...found].sort((a, b) => a - b));
      assert.ok(!found.includes(k));
      for (let j: number = 0; j < points.length; ++j)
        if (j !== k && Math.hypot(points[j]![0] - points[k]![0], points[j]![1] - points[k]![1]) <= 1)
          assert.ok(found.includes(j), `${k} misses ${j}`);
    }
    assert.deepEqual(query(3), []);
  });

  test("returns only agents in the eight surrounding cells", () => {
    const query = prepareSteerCrowdNeighbours(3)(stacked([[0.5, 0.5], [2.5, 0.5], [1.5, 1.5]]), 1);
    // Cells (0, 0) and (2, 0) are two apart; both border cell (1, 1).
    assert.deepEqual(query(0), [2]);
    assert.deepEqual(query(2), [0, 1]);
  });
});
