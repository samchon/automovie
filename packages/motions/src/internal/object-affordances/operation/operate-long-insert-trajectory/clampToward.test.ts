import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { clampToward } from "./clampToward";

describe("clampToward", () => {
  test("reaches a goal inside the range", () => {
    assert.equal(clampToward(0.2, 0.6, { lo: 0, hi: 1 }), 0.6);
    assert.equal(clampToward(0.6, 0.2, { lo: 0, hi: 1 }), 0.2);
  });

  test("stops at the range's bound on the way to a goal past it", () => {
    assert.equal(clampToward(0.2, 1.5, { lo: 0, hi: 1 }), 1);
    assert.equal(clampToward(0.6, -0.5, { lo: 0, hi: 1 }), 0);
  });

  test("never moves back past where it started", () => {
    // Already beyond the upper bound and still moving up: it stays put.
    assert.equal(clampToward(1.4, 2, { lo: 0, hi: 1 }), 1.4);
    // Already below the lower bound and still moving down: it stays put.
    assert.equal(clampToward(-0.3, -1, { lo: 0, hi: 1 }), -0.3);
  });
});
