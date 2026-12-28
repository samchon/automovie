import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
      1e-6,
      true,
    );
    assert.ok(Math.abs(result.lengthMm - 10) < 1e-13);
    assert.ok(result.differenceMm < 1e-13);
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
  test("halves toward a kink until the sum keeps the deviation", () => {
    // The integral of |t - 1/3| over [0, 1] is (1/9 + 4/9) / 2.
    for (const deviationMm of [1e-3, 1e-6]) {
      let reads = 0;
      const result = measure(
        [
          {
            domain: { start: 0, end: 1 },
            derivative: (t) => {
              ++reads;
              return [t - 1 / 3, 0, 0];
            },
          },
        ],
        deviationMm,
        false,
      );
      assert.ok(result.differenceMm <= deviationMm);
      assert.ok(Math.abs(result.lengthMm - 5 / 18) <= deviationMm);
      // Only the half that holds the kink goes on: 16 reads for each halving.
      assert.ok(reads <= 8 + 32 * Math.ceil(Math.log2(1 / deviationMm)));
    }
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
    assert.equal(result.lengthMm, 0);
  });
  test("reports an overflowing weighted contribution", () => {
    const result = measure(
      [{ domain: { start: 0, end: Number.MAX_VALUE }, derivative: constant([4, 0, 0]) }],
      1,
      false,
    );
    assert.equal(result.overflowedContribution, true);
    assert.equal(result.lengthMm, Infinity);
  });
  test("reports nodes that collapse onto their interval ends", () => {
    const result = measure(
      [{ domain: { start: 1, end: 1 + 2 ** -52 }, derivative: constant([1, 0, 0]) }],
      1,
      false,
    );
    assert.equal(result.collapsedNode, true);
  });

  test("hoists piece domain reads instead of re-reading domain on every adaptive subdivision (NM15)", () => {
    let domainReads: number = 0;
    const domain = {
      get start(): number {
        domainReads += 1;
        return 0;
      },
      get end(): number {
        domainReads += 1;
        return 1;
      },
    };
    const result = measure(
      [{ domain, derivative: (t) => [t - 1 / 3, 0, 0] }],
      1e-6,
      false,
    );
    assert.ok(Math.abs(result.lengthMm - 5 / 18) <= 1e-6);
    assert.ok(
      domainReads <= 4,
      `expected <= 4 domain property reads across adaptive quadrature, got ${domainReads}`,
    );
  });
});
