import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { decomposeFiniteBinary64 } from "./decomposeFiniteBinary64";

describe("decomposeFiniteBinary64", () => {
  test("includes the implicit bit of a normal value", () => {
    assert.deepEqual(decomposeFiniteBinary64(1), { significand: 2n ** 52n, exponent: -52 });
    assert.deepEqual(decomposeFiniteBinary64(-0.75), { significand: -(3n * 2n ** 51n), exponent: -53 });
    assert.deepEqual(decomposeFiniteBinary64(Number.MAX_VALUE), { significand: 2n ** 53n - 1n, exponent: 971 });
  });

  test("puts subnormals and both zeros at exponent -1074", () => {
    assert.deepEqual(decomposeFiniteBinary64(Number.MIN_VALUE), { significand: 1n, exponent: -1074 });
    assert.deepEqual(decomposeFiniteBinary64(0), { significand: 0n, exponent: -1074 });
    assert.deepEqual(decomposeFiniteBinary64(-0), { significand: 0n, exponent: -1074 });
    assert.deepEqual(decomposeFiniteBinary64(-Number.MIN_VALUE), { significand: -1n, exponent: -1074 });
  });

  test("round-trips through significand times a power of two", () => {
    for (const value of [0.1, -123.456, 1e-310, 6.02e23]) {
      const { significand, exponent } = decomposeFiniteBinary64(value);
      assert.equal(Number(significand) * 2 ** exponent, value);
    }
  });
});
