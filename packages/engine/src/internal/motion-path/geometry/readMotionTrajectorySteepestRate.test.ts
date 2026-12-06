import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readMotionTrajectorySteepestRate } from "./readMotionTrajectorySteepestRate";

describe("readMotionTrajectorySteepestRate", () => {
  test("reads a clothoid's constant rate", () => {
    assert.equal(readMotionTrajectorySteepestRate({ start: 0, rate: -0.2, inserted: false }, 3), -0.2);
  });

  test("reads a Bloss row's middle when the run reaches it: 3 Δκ / 2 L", () => {
    assert.equal(readMotionTrajectorySteepestRate({ start: 0, rate: 0, inserted: false, bloss: { full: 4, offset: 0, change: 2 } }, 4), 0.75);
  });

  test("reads the run's end when it stops short of the middle, and the start once past it", () => {
    // 6 (2 / 4) t (1 - t) at t = 1/4 is 0.5625.
    assert.equal(readMotionTrajectorySteepestRate({ start: 0, rate: 0, inserted: false, bloss: { full: 4, offset: 0, change: 2 } }, 1), 0.5625);
    assert.equal(readMotionTrajectorySteepestRate({ start: 0, rate: 0, inserted: false, bloss: { full: 4, offset: 3, change: 2 } }, 1), 0.5625);
  });
});
