import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ratioArchetypeMassArithmetic } from "./ratioArchetypeMassArithmetic";

test("divides an ordinary product by another", (): void => {
  assert.equal(ratioArchetypeMassArithmetic(3, 4, 2, 6), 1);
  assert.equal(ratioArchetypeMassArithmetic(0, 4, 2, 6), 0);
});

test("keeps a representable ratio whose products overflow or underflow", (): void => {
  assert.equal(ratioArchetypeMassArithmetic(2 ** 600, 2 ** 600, 2 ** 600, 2 ** 599), 2);
  assert.equal(ratioArchetypeMassArithmetic(2 ** -600, 2 ** -600, 2 ** -600, 2 ** -601), 2);
  assert.equal(ratioArchetypeMassArithmetic(1, 1, 3, 2 ** -1060), 2 ** 1060 / 3);
});

test("refuses a negative numerator factor and a nonpositive denominator factor", (): void => {
  for (const [a, b, c, d] of [
    [-1, 1, 1, 1],
    [1, -1, 1, 1],
    [1, 1, 0, 1],
    [1, 1, 1, -1],
  ] satisfies [number, number, number, number][])
    assert.throws(() => ratioArchetypeMassArithmetic(a, b, c, d), Error);
});
