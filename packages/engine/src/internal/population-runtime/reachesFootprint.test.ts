import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reachesFootprint } from "./reachesFootprint";

const BOUNDS = { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 5, z: 2 } };

function square(x: number, z: number, side: number) {
  return [
    { x, y: 0, z },
    { x: x + side, y: 0, z },
    { x: x + side, y: 0, z: z + side },
    { x, y: 0, z: z + side },
  ];
}

describe("reachesFootprint", () => {
  test("reaches an overlapping or touching extent and misses a separated one", () => {
    assert.equal(reachesFootprint(square(1, 1, 3), BOUNDS), true);
    // Touching at x = 2 counts, closed intervals.
    assert.equal(reachesFootprint(square(2, 0, 1), BOUNDS), true);
    assert.equal(reachesFootprint(square(3, 0, 1), BOUNDS), false);
    assert.equal(reachesFootprint(square(0, -2, 1), BOUNDS), false);
  });

  test("ignores height", () => {
    const high = square(0.5, 0.5, 1).map((point) => ({ ...point, y: 100 }));
    assert.equal(reachesFootprint(high, BOUNDS), true);
  });
});
