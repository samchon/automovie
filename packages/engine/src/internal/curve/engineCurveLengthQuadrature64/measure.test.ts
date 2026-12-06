import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measure } from "./measure";

describe("measure", () => {
  const constant =
    (v: readonly [number, number, number]) =>
    (): readonly [number, number, number] =>
      v;
  test("integrates a constant speed to speed times width", () => {
    // |(3, 4, 0)| = 5 over [0, 2]; the weights sum to 2.
    const result = measure(
      [{ domain: { start: 0, end: 2 }, derivative: constant([3, 4, 0]) }],
      3,
      true,
    );
    assert.ok(Math.abs(result.coarseMm - 10) < 1e-13);
    assert.ok(Math.abs(result.fineMm - 10) < 1e-13);
    assert.deepStrictEqual(
      [
        result.overflowedDerivative,
        result.underflowingContribution,
        result.overflowedContribution,
        result.collapsedNode,
      ],
      [false, false, false, false],
    );
  });
  test("reads endpoint speeds only when asked", () => {
    const max: number = Number.MAX_VALUE;
    const derivative = (t: number): readonly [number, number, number] =>
      t === 2 ? [max, max, 0] : [1, 0, 0];
    const piece = { domain: { start: 0, end: 2 }, derivative };
    assert.equal(measure([piece], 1, true).overflowedDerivative, true);
    assert.equal(measure([piece], 1, false).overflowedDerivative, false);
  });
  test("reports a positive speed whose weighted contribution underflows", () => {
    const result = measure(
      [{ domain: { start: 0, end: 1 }, derivative: constant([Number.MIN_VALUE, 0, 0]) }],
      1,
      false,
    );
    assert.equal(result.underflowingContribution, true);
    assert.equal(result.coarseMm, 0);
  });
  test("reports an overflowing weighted contribution", () => {
    const result = measure(
      [{ domain: { start: 0, end: Number.MAX_VALUE }, derivative: constant([4, 0, 0]) }],
      1,
      false,
    );
    assert.equal(result.overflowedContribution, true);
    assert.equal(result.coarseMm, Infinity);
  });
  test("reports nodes that collapse onto their interval ends", () => {
    const result = measure(
      [{ domain: { start: 1, end: 1 + 2 ** -52 }, derivative: constant([1, 0, 0]) }],
      1,
      false,
    );
    assert.equal(result.collapsedNode, true);
  });
});
