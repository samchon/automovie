import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitTensionSpline } from "./fitTensionSpline";

describe("fitTensionSpline", () => {
  test("keeps tension 0 for a profile the cubic already bounds", () => {
    const m: Float64Array = new Float64Array(3).fill(9);
    const scratch: Float64Array = new Float64Array(7 * 3 + 17);
    assert.equal(fitTensionSpline([0, 1, 2], [0, 1, 0], 3, 0, m, scratch), 0);
    // The natural cubic of the peak: M = (0, -3, 0).
    assert.equal(m[0], 0);
    assert.ok(Math.abs(m[1]! + 3) <= 1e-15);
    assert.equal(m[2], 0);
  });

  test("raises the tension on a step to a bisected bracket point", () => {
    // The cubic step undershoots by 0.128 > 0.1, so the search doubles from
    // 1/2 and bisects ten times: the result is a positive multiple of
    // 2^-11 no larger than 64, with the step's antisymmetric derivatives.
    const m: Float64Array = new Float64Array(4);
    const scratch: Float64Array = new Float64Array(7 * 4 + 17);
    const tension: number = fitTensionSpline(
      [0, 1, 2, 3],
      [0, 0, 1, 1],
      4,
      0,
      m,
      scratch,
    );
    assert.ok(tension > 0 && tension <= 64);
    assert.equal(Number.isInteger(tension * 2048), true);
    assert.equal(m[0], 0);
    assert.equal(m[3], 0);
    assert.ok(m[1]! > 0);
    assert.ok(Math.abs(m[1]! + m[2]!) <= 1e-12);
  });

  test("writes zero derivatives for an open profile under three knots", () => {
    const m: number[] = [9, 9];
    assert.equal(fitTensionSpline([0, 1], [0, 1], 2, 0, m, []), 0);
    assert.deepEqual(m, [0, 0]);
  });

  test("writes 0 for one periodic knot and nothing for none", () => {
    const one: number[] = [9];
    assert.equal(fitTensionSpline([0], [1], 1, 2, one, []), 0);
    assert.deepEqual(one, [0]);
    const none: number[] = [9];
    assert.equal(fitTensionSpline([], [], 0, 2, none, []), 0);
    assert.deepEqual(none, [9]);
  });
});
