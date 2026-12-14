import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { adjacentFloat64 } from "./adjacentFloat64";

describe("adjacentFloat64", () => {
  test("steps zero down to the negative subnormal and names an overflowing step", () => {
    assert.equal(adjacentFloat64(0, false), -Number.MIN_VALUE);
    assert.throws(() => adjacentFloat64(Number.MAX_VALUE, true), /overflowing/);
    assert.throws(() => adjacentFloat64(-Number.MAX_VALUE, false), /overflowing/);
  });

  test("steps one unit in the last place on either side of a power of two", () => {
    // Above 1 the spacing is 2^-52; below it, 2^-53.
    assert.equal(adjacentFloat64(1, true), 1 + 2 ** -52);
    assert.equal(adjacentFloat64(1, false), 1 - 2 ** -53);
    assert.equal(adjacentFloat64(-1, true), -1 + 2 ** -53);
    assert.equal(adjacentFloat64(-1, false), -1 - 2 ** -52);
  });

  test("carries across the low word", () => {
    // 2^32 ulps above 1 the low word wraps into the high word.
    const below: number = 1 + (2 ** 32 - 1) * 2 ** -52;
    assert.equal(adjacentFloat64(below, true), 1 + 2 ** 32 * 2 ** -52);
    assert.equal(adjacentFloat64(1 + 2 ** 32 * 2 ** -52, false), below);
  });

  test("steps zero to the signed smallest subnormal and back to a zero of its sign", () => {
    assert.equal(adjacentFloat64(0, true), Number.MIN_VALUE);
    assert.equal(adjacentFloat64(-0, false), -Number.MIN_VALUE);
    assert.ok(Object.is(adjacentFloat64(Number.MIN_VALUE, false), 0));
    assert.ok(Object.is(adjacentFloat64(-Number.MIN_VALUE, true), -0));
  });

  test("throws for an infinity and a step past the largest finite value", () => {
    assert.throws(() => adjacentFloat64(Infinity, false));
    assert.throws(() => adjacentFloat64(Number.MAX_VALUE, true));
    assert.equal(adjacentFloat64(Number.MAX_VALUE, false), Number.MAX_VALUE - 2 ** 971);
  });
});
