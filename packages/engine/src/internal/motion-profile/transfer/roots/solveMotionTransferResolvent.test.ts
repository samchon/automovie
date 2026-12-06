import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { solveMotionTransferResolvent } from "./solveMotionTransferResolvent";

describe("solveMotionTransferResolvent", () => {
  test("returns three real roots of x^3 - 6 x^2 + 11 x - 6", () => {
    const x: number[] = [];
    assert.equal(solveMotionTransferResolvent(x, -6, 11, -6), 3);
    const sorted: number[] = [...x].sort((a, b) => a - b);
    sorted.forEach((root, i) => assert.ok(Math.abs(root - (i + 1)) < 1e-12, `${sorted}`));
  });

  test("returns one real root of x^3 - 8 with the complex pair's real and imaginary parts", () => {
    const x: number[] = [];
    assert.equal(solveMotionTransferResolvent(x, 0, 0, -8), 1);
    assert.equal(x[0], 2);
    assert.equal(x[1], -1);
    assert.ok(Math.abs(x[2]! - Math.sqrt(3)) < 1e-15);
  });

  test("returns two distinct roots of (x - 1)^2 (x + 2), repeating the double root", () => {
    const x: number[] = [];
    assert.equal(solveMotionTransferResolvent(x, 0, -3, 2), 2);
    assert.deepEqual(x, [-2, 1, 1]);
  });
});
