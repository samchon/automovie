import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";

const ONE = { significand: 1n, exponent: 0 };
const dyadic = (significand: bigint, exponent: number = 0) => ({ significand, exponent });

test("rounds an exact rational to the nearest binary64 as IEEE 754 division does", (): void => {
  for (const [n, d] of [
    [1n, 3n],
    [2n, 3n],
    [22n, 7n],
    [-10n, 4n],
    [7n, -9n],
  ] satisfies [bigint, bigint][])
    assert.equal(quotientArchetypeMassArithmetic(dyadic(n), dyadic(d)), Number(n) / Number(d), `${n}/${d}`);
});

test("breaks a tie to the even significand", (): void => {
  // 2^53 + 1 and 2^53 + 3 lie halfway between representable neighbours 2 apart.
  assert.equal(quotientArchetypeMassArithmetic(dyadic(2n ** 53n + 1n), ONE), 2 ** 53);
  assert.equal(quotientArchetypeMassArithmetic(dyadic(2n ** 53n + 3n), ONE), 2 ** 53 + 4);
});

test("rounds into the subnormals and to signed zero below half the least subnormal", (): void => {
  // 2^-1075 is halfway between 0 and 2^-1074: the even neighbour is 0.
  assert.ok(Object.is(quotientArchetypeMassArithmetic(dyadic(1n, -1075), ONE), 0));
  assert.equal(quotientArchetypeMassArithmetic(dyadic(3n, -1076), ONE), Number.MIN_VALUE);
  assert.equal(quotientArchetypeMassArithmetic(dyadic(3n, -1075), ONE), 2 * Number.MIN_VALUE);
  assert.ok(Object.is(quotientArchetypeMassArithmetic(dyadic(-1n, -2000), ONE), -0));
});

test("overflows to a signed infinity past the largest finite value and keeps it below", (): void => {
  assert.equal(quotientArchetypeMassArithmetic(dyadic(1n, 1024), ONE), Infinity);
  assert.equal(quotientArchetypeMassArithmetic(dyadic(-1n, 1024), ONE), -Infinity);
  // MAX_VALUE is (2^53 - 1) · 2^971.
  assert.equal(quotientArchetypeMassArithmetic(dyadic(2n ** 53n - 1n, 971), ONE), Number.MAX_VALUE);
  assert.equal(quotientArchetypeMassArithmetic(dyadic(0n, 5), dyadic(3n)), 0);
});
