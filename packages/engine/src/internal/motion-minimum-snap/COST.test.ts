import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { BASIS } from "./BASIS";
import { COST } from "./COST";

describe("COST", () => {
  // Five-point Gauss-Legendre on [0, 1] integrates degree 9 exactly; snap products have degree 6.
  const nodes: readonly number[] = [0, -Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, -Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3];
  const weights: readonly number[] = [128 / 225, (322 + 13 * Math.sqrt(70)) / 900, (322 + 13 * Math.sqrt(70)) / 900, (322 - 13 * Math.sqrt(70)) / 900, (322 - 13 * Math.sqrt(70)) / 900];
  const snap = (column: readonly number[], u: number): number =>
    column.reduce((sum: number, c: number, i: number): number => (i < 4 ? sum : sum + c * i * (i - 1) * (i - 2) * (i - 3) * u ** (i - 4)), 0);

  test("holds ∫₀¹ s_i'''' s_j'''' du for every pair of unit columns", () => {
    for (let i: number = 0; i < BASIS.length; ++i)
      for (let j: number = 0; j < BASIS.length; ++j) {
        let integral: number = 0;
        nodes.forEach((node: number, k: number): void => {
          const u: number = (node + 1) / 2;
          integral += (weights[k]! / 2) * snap(BASIS[i]!, u) * snap(BASIS[j]!, u);
        });
        assert.ok(nclose(COST[i]![j]!, integral, 1e-9 * Math.max(1, Math.abs(integral))), `${i},${j}`);
      }
  });

  test("is symmetric", () => {
    for (let i: number = 0; i < COST.length; ++i)
      for (let j: number = 0; j < i; ++j) assert.equal(COST[i]![j], COST[j]![i]);
  });
});
