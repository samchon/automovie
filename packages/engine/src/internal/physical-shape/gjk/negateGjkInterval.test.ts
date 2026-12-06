import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { negateGjkInterval } from "./negateGjkInterval";

describe("negateGjkInterval", () => {
  it("negates and swaps the endpoints", () => {
    assert.deepEqual(negateGjkInterval([1, 2]), [-2, -1]);
    assert.deepEqual(negateGjkInterval([-Infinity, 0.5]), [-0.5, Infinity]);
  });

  it("round-trips, signed zeros included", () => {
    const [lo, hi] = negateGjkInterval(negateGjkInterval([0, 3]));
    assert.ok(Object.is(lo, 0) && hi === 3);
    const [a, b] = negateGjkInterval([0, 0]);
    assert.ok(Object.is(a, -0) && Object.is(b, -0));
  });
});
