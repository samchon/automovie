import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { localProductArchetypeMassArithmetic } from "./localProductArchetypeMassArithmetic";

test("forms a normal product and an exactly representable subnormal one", (): void => {
  assert.equal(localProductArchetypeMassArithmetic(1.5, 4), 6);
  // 2^-1000 · 2^-60 = 2^-1060 is a subnormal power of two, held exactly.
  assert.equal(localProductArchetypeMassArithmetic(2 ** -1000, 2 ** -60), 2 ** -1060);
});

test("gives no weight for a subnormal product that lost bits, an underflow or an overflow", (): void => {
  // 1.5 · 2^-1074 needs a bit below the least subnormal.
  assert.equal(localProductArchetypeMassArithmetic(1.5, Number.MIN_VALUE), null);
  assert.equal(localProductArchetypeMassArithmetic(2 ** -600, 2 ** -600), null);
  assert.equal(localProductArchetypeMassArithmetic(2 ** 600, 2 ** 600), null);
});

test("refuses a nonpositive factor", (): void => {
  assert.throws(() => localProductArchetypeMassArithmetic(0, 1), Error);
  assert.throws(() => localProductArchetypeMassArithmetic(1, -1), Error);
});
