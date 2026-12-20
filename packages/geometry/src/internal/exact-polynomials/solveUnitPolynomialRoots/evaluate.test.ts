import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { evaluate } from "./evaluate";

describe("evaluate", () => {
  test("keeps exact scaling for a signed subnormal argument", () => {
    const d: bigint = 1n << 1074n;
    // (x - 1)^3 times d cubed at x = -1/d is -(1 + d)^3.
    assert.equal(
      evaluate([-1n, 3n, -3n, 1n], { numerator: -1n, denominator: d }),
      -(d + 1n) * (d + 1n) * (d + 1n),
    );
  });

  test("scales the value by the denominator to the degree", () => {
    // (x^2 - 2) at 3/2 is 1/4, times 2^2.
    assert.equal(evaluate([-2n, 0n, 1n], { numerator: 3n, denominator: 2n }), 1n);
  });

  test("keeps the sign of a negative value", () => {
    // (x^2 - 2) at 4/3 is -2/9, times 3^2.
    assert.equal(evaluate([-2n, 0n, 1n], { numerator: 4n, denominator: 3n }), -2n);
  });

  test("returns a constant unchanged", () => {
    assert.equal(evaluate([-7n], { numerator: 1n, denominator: 5n }), -7n);
  });
});
