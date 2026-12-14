import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { bitLength } from "./bitLength";

describe("bitLength", () => {
  test("matches binary string length across 32-bit, 53-bit, 64-bit, and multi-limb boundaries", () => {
    const exponents: readonly number[] = [
      0, 1, 2, 15, 31, 32, 33, 52, 53, 54, 63, 64, 65, 127, 128, 129, 255, 256,
      511, 512, 1000, 1024, 2047, 2048,
    ];
    for (const exp of exponents) {
      const power: bigint = 1n << BigInt(exp);
      assert.equal(bitLength(power), power.toString(2).length);
      if (power > 1n) {
        const below: bigint = power - 1n;
        assert.equal(bitLength(below), below.toString(2).length);
      }
      const above: bigint = power + 1n;
      assert.equal(bitLength(above), above.toString(2).length);
    }
  });
});
