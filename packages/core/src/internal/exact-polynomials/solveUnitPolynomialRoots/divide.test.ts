import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { divide } from "./divide";

describe("divide", () => {
  test("keeps quotient gaps and leaves shared inputs intact", () => {
    // Two eliminations yield 4(x^4 + 3) = (2x^2 - 1)(2x^2 + 1) + 13.
    const a: bigint[] = [3n, 0n, 0n, 0n, 1n];
    const b: bigint[] = [1n, 0n, 2n];
    assert.deepEqual(divide(a, b), {
      quotient: [-1n, 0n, 2n],
      remainder: [13n],
    });
    assert.deepEqual(a, [3n, 0n, 0n, 0n, 1n]);
    assert.deepEqual(b, [1n, 0n, 2n]);
  });

  test("divides exactly by a monic factor", () => {
    // (x^2 - 1) / (x - 1) = x + 1.
    assert.deepEqual(divide([-1n, 0n, 1n], [-1n, 1n]), {
      quotient: [1n, 1n],
      remainder: [],
    });
  });

  test("scales the dividend by the divisor's leading magnitude only", () => {
    // 2^2 x^2 = (1 - 2x)(-1 - 2x) + 1: the factor 4 is positive although
    // the divisor's leading coefficient is negative.
    assert.deepEqual(divide([0n, 0n, 1n], [1n, -2n]), {
      quotient: [-1n, -2n],
      remainder: [1n],
    });
  });

  test("returns the dividend as remainder when its degree is lower", () => {
    assert.deepEqual(divide([3n], [1n, 1n]), { quotient: [], remainder: [3n] });
  });
});
