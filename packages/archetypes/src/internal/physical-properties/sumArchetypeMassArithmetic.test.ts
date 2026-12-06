import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";

test("sums ordinary contributions in order", (): void => {
  assert.equal(sumArchetypeMassArithmetic([1, 2, -0.5]), 2.5);
  assert.equal(sumArchetypeMassArithmetic([]), 0);
});

test("recovers a finite sum whose running total passed the largest finite value", (): void => {
  const max: number = Number.MAX_VALUE;
  assert.equal(sumArchetypeMassArithmetic([max, max, -max]), max);
  assert.equal(sumArchetypeMassArithmetic([max, max]), Infinity);
  assert.equal(sumArchetypeMassArithmetic([-max, -max]), -Infinity);
});
