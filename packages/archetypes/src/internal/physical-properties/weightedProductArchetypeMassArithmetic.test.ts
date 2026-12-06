import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightedProductArchetypeMassArithmetic } from "./weightedProductArchetypeMassArithmetic";

test("allocates mass·weight/(scale·total) to each geometric product", (): void => {
  // 12 kg over a weight of 2 out of a normalised total of 3 at scale 2: 4 kg.
  const product = weightedProductArchetypeMassArithmetic(12, 2, 2, 3);
  assert.equal(product(1), 4);
  assert.equal(product(0.5, 3), 6);
  assert.equal(product(-1, 2, 0.25), -2);
  assert.equal(product(0, 5), 0);
});

test("rounds once when the allocated mass itself is not a normal binary64", (): void => {
  // The allocation 2^-1060 is subnormal; times 2^100 it is exactly 2^-960.
  const tiny = weightedProductArchetypeMassArithmetic(2 ** -1000, 2 ** -60, 1, 1);
  assert.equal(tiny(2 ** 100), 2 ** -960);
  // The allocation 2^1030 overflows; times 2^-100 it is exactly 2^930.
  const huge = weightedProductArchetypeMassArithmetic(2 ** 1000, 2 ** 30, 1, 1);
  assert.equal(huge(2 ** -100), 2 ** 930);
});
