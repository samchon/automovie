import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";

test("multiplies ordinary factors directly, the unused ones one", (): void => {
  assert.equal(productArchetypeMassArithmetic(1.5, 4), 6);
  assert.equal(productArchetypeMassArithmetic(1.5, 4, -2, 0.25), -3);
  assert.equal(productArchetypeMassArithmetic(0, Number.MAX_VALUE, Number.MAX_VALUE), 0);
});

test("rounds once a product whose partial products overflow or underflow", (): void => {
  assert.equal(productArchetypeMassArithmetic(2 ** 600, 2 ** 600, 2 ** -600, 2 ** -600), 1);
  assert.equal(productArchetypeMassArithmetic(2 ** -600, 2 ** -600, 2 ** 600, 2 ** 600), 1);
  // A subnormal partial product loses bits: 3·2^-1074 · 2^-2 · 2^4 is exactly 12·2^-1074.
  assert.equal(productArchetypeMassArithmetic(3 * Number.MIN_VALUE, 0.25, 16), 12 * Number.MIN_VALUE);
});

test("overflows or underflows only at the final result", (): void => {
  assert.equal(productArchetypeMassArithmetic(2 ** 600, 2 ** 600), Infinity);
  assert.equal(productArchetypeMassArithmetic(-(2 ** 600), 2 ** 600), -Infinity);
  assert.equal(productArchetypeMassArithmetic(2 ** -600, 2 ** -600), 0);
});
