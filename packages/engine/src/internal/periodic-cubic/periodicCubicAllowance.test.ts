import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { periodicCubicAllowance } from "./periodicCubicAllowance";

describe("periodicCubicAllowance", () => {
  // gamma7 = 7u / (1 - 7u) with u = EPSILON / 2, so gamma7 is just above 3.5 EPSILON.
  const gamma: number = 3.5 * Number.EPSILON;

  test("bounds a constant reader by gamma7 |y|", () => {
    const bound: number = periodicCubicAllowance(1, 0, 0, 0, 1, 0);
    assert.ok(bound >= gamma && bound <= gamma * (1 + 1e-10), `${bound}`);
  });

  test("grows with the cell extent through Q", () => {
    // Q = |y| + T(|s| + T(|A| + T|D|/H)) = 0 + 2 (1 + 0) = 2.
    const bound: number = periodicCubicAllowance(0, 1, 0, 0, 1, 2);
    assert.ok(bound >= 2 * gamma && bound <= 2 * gamma * (1 + 1e-10), `${bound}`);
  });

  test("keeps an underflow allowance for zero data", () => {
    assert.ok(periodicCubicAllowance(0, 0, 0, 0, 1, 0) > 0);
  });
});
