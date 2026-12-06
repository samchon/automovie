import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAccumulated } from "./prepareAccumulated";

describe("prepareAccumulated", () => {
  test("adds (c(u) - p) c'(u) by ascending powers into the running coefficients", () => {
    const c: number[] = [1, -2, 0.5, 3];
    const p: number = 0.25;
    const coefficients: number[] = [1, 1, 1, 1, 1, 1];
    prepareAccumulated(c)(p, coefficients);
    const value = (u: number): number => c[0]! + u * (c[1]! + u * (c[2]! + u * c[3]!));
    const slope = (u: number): number => c[1]! + u * (2 * c[2]! + 3 * u * c[3]!);
    for (const u of [-1, 0, 0.4, 2]) {
      const poly: number = coefficients.reduceRight((sum, k) => sum * u + k, 0);
      const expected: number = (value(u) - p) * slope(u) + (1 + u + u ** 2 + u ** 3 + u ** 4 + u ** 5);
      assert.ok(Math.abs(poly - expected) < 1e-12 * Math.max(1, Math.abs(expected)), `u = ${u}`);
    }
  });
});
