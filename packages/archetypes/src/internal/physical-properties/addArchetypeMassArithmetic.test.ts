import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addArchetypeMassArithmetic } from "./addArchetypeMassArithmetic";

test("aligns dyadic terms to their least exponent and sums them exactly", (): void => {
  // 3 + 1/4 = 13/4.
  assert.deepEqual(
    addArchetypeMassArithmetic([
      { significand: 3n, exponent: 0 },
      { significand: 1n, exponent: -2 },
    ]),
    { significand: 13n, exponent: -2 },
  );
  // 2^600 - 2^600 + 2^-600 keeps the small term exactly.
  assert.deepEqual(
    addArchetypeMassArithmetic([
      { significand: 1n, exponent: 600 },
      { significand: -1n, exponent: 600 },
      { significand: 1n, exponent: -600 },
    ]),
    { significand: 1n, exponent: -600 },
  );
});

test("lets zero terms leave the alignment alone and sums nothing to zero", (): void => {
  assert.deepEqual(
    addArchetypeMassArithmetic([
      { significand: 0n, exponent: -1000 },
      { significand: 5n, exponent: 3 },
    ]),
    { significand: 5n, exponent: 3 },
  );
  assert.deepEqual(addArchetypeMassArithmetic([]), { significand: 0n, exponent: 0 });
});
