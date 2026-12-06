import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";

test("scales weights by the largest so their total cannot overflow", (): void => {
  assert.deepEqual(normalizationArchetypeMassArithmetic([1, 4, 2]), { scale: 4, total: 1.75 });
  const max: number = Number.MAX_VALUE;
  assert.deepEqual(normalizationArchetypeMassArithmetic([max, max, 0]), { scale: max, total: 2 });
});

test("refuses a negative weight and weights with no positive member", (): void => {
  assert.throws(() => normalizationArchetypeMassArithmetic([1, -1]), Error);
  assert.throws(() => normalizationArchetypeMassArithmetic([0, 0]), Error);
  assert.throws(() => normalizationArchetypeMassArithmetic([]), Error);
});
