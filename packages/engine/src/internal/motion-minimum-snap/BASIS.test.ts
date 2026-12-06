import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { BASIS } from "./BASIS";
import { ORDERS } from "./ORDERS";

describe("BASIS", () => {
  // Derivative k of Σ c_i u^i at u.
  const derivative = (coefficients: readonly number[], k: number, u: number): number =>
    coefficients.reduce((sum: number, c: number, i: number): number => {
      if (i < k) return sum;
      let factor: number = 1;
      for (let j: number = 0; j < k; ++j) factor *= i - j;
      return sum + c * factor * u ** (i - k);
    }, 0);

  test("gives each column one unit endpoint derivative and zero for every other", () => {
    // Columns 0-2 are the first key's derivatives 1-3; columns 3-6 the second key's 0-3.
    BASIS.forEach((column: readonly number[], index: number): void => {
      const atSecond: boolean = index >= 3;
      for (let k: number = 0; k < 4; ++k) {
        const first: number = derivative(column, k, 0);
        const second: number = derivative(column, k, 1);
        assert.ok(nclose(first, !atSecond && k === ORDERS[index] ? 1 : 0, 1e-12), `column ${index} u=0 order ${k}`);
        assert.ok(nclose(second, atSecond && k === ORDERS[index] ? 1 : 0, 1e-12), `column ${index} u=1 order ${k}`);
      }
    });
  });
});
