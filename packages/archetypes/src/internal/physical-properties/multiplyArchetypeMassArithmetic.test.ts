import { AutoMovieEngineMath } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyArchetypeMassArithmetic } from "./multiplyArchetypeMassArithmetic";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";

const ONE = { significand: 1n, exponent: 0 };

test("multiplies the factors' significands and adds their exponents with no rounding", (): void => {
  const product = multiplyArchetypeMassArithmetic([0.75, 6, 2 ** -900], AutoMovieEngineMath.decomposeFiniteBinary64);
  // 0.75 · 6 · 2^-900 = 4.5 · 2^-900.
  assert.equal(quotientArchetypeMassArithmetic(product, ONE), 4.5 * 2 ** -900);
  // 2^800 · 2^800 · 2^-1000 is exactly 2^600 although the first pair overflows binary64.
  const wide = multiplyArchetypeMassArithmetic([2 ** 800, 2 ** 800, 2 ** -1000], AutoMovieEngineMath.decomposeFiniteBinary64);
  assert.equal(quotientArchetypeMassArithmetic(wide, ONE), 2 ** 600);
});

test("is the dyadic one for no factors and carries a negative sign", (): void => {
  assert.deepEqual(multiplyArchetypeMassArithmetic([], AutoMovieEngineMath.decomposeFiniteBinary64), ONE);
  const negative = multiplyArchetypeMassArithmetic([-3, 0.5], AutoMovieEngineMath.decomposeFiniteBinary64);
  assert.equal(quotientArchetypeMassArithmetic(negative, ONE), -1.5);
});
