import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sturm } from "./sturm";

describe("sturm", () => {
  test("ends x^2 - 1's sequence at a nonzero constant", () => {
    // p, p' = 2x and the negated remainder of 2p by p', which is 2.
    assert.deepEqual(sturm([-1n, 0n, 1n], false), [
      [-1n, 0n, 1n],
      [0n, 2n],
      [2n],
    ]);
  });

  test("makes every term primitive on request", () => {
    assert.deepEqual(sturm([-1n, 0n, 1n], true), [
      [-1n, 0n, 1n],
      [0n, 1n],
      [1n],
    ]);
  });

  test("ends a repeated root's sequence at the common factor", () => {
    // (x - 1)^2 and its derivative share x - 1, up to scale.
    assert.deepEqual(sturm([1n, -2n, 1n], false), [
      [1n, -2n, 1n],
      [-2n, 2n],
    ]);
  });
});
