import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFixedMotionTrajectoryVector } from "./prepareFixedMotionTrajectoryVector";

describe("prepareFixedMotionTrajectoryVector", () => {
  // Component 0 rests at both ends: x(u) = 1 + 2 (3u² − 2u³).
  // Component 1 moves at its end rates of 2 per second: x(t) = 10 + 2t.
  const read = prepareFixedMotionTrajectoryVector({
    start: 0,
    end: 2,
    startState: [1, 10],
    endState: [3, 14],
    first: [0, 2],
    last: [0, 2],
  });

  test("evaluates the cubic Hermite through both knots and rates", () => {
    assert.deepEqual(read(1, 0, 2), [2, 12]);
    // u = 1/4: 1 + 2 (3/16 − 2/64) = 1.3125.
    assert.deepEqual(read(0.5, 0, 2), [1.3125, 11]);
  });

  test("reads only the requested block, with the whole vector's values", () => {
    for (const t of [0.25, 0.5, 1.75])
      assert.deepEqual(read(t, 1, 1), [read(t, 0, 2)[1]]);
    assert.deepEqual(read(0.5, 0, 1), [1.3125]);
    assert.deepEqual(read(0.5, 2, 0), []);
  });

  test("holds the knot states at and beyond the interval's ends", () => {
    assert.deepEqual(read(0, 0, 2), [1, 10]);
    assert.deepEqual(read(-5, 1, 1), [10]);
    assert.deepEqual(read(2, 0, 2), [3, 14]);
    assert.deepEqual(read(9, 0, 1), [3]);
  });

  test("weights an overflowing rate by the duration after the basis", () => {
    // duration · MAX_VALUE overflows, so the basis weight 1/8 takes the
    // duration first: (1/8 · 2) · MAX_VALUE = MAX_VALUE / 4 at the midpoint.
    const steep = prepareFixedMotionTrajectoryVector({
      start: 0,
      end: 2,
      startState: [0],
      endState: [0],
      first: [Number.MAX_VALUE],
      last: [0],
    });
    assert.deepEqual(steep(1, 0, 1), [Number.MAX_VALUE / 4]);
  });

  test("reads an empty state as an empty vector", () => {
    const empty = prepareFixedMotionTrajectoryVector({
      start: 0,
      end: 1,
      startState: [],
      endState: [],
      first: [],
      last: [],
    });
    assert.deepEqual(empty(0.5, 0, 0), []);
  });
});
