import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { multiplyUint32 } from "./multiplyUint32";

describe("multiplyUint32", () => {
  test("keeps small products in the low word", () => {
    assert.deepEqual(multiplyUint32(3, 5), [0, 15]);
  });

  test("carries 2^16 * 2^16 into the high word", () => {
    assert.deepEqual(multiplyUint32(0x10000, 0x10000), [1, 0]);
  });

  test("gives zero words for a zero factor", () => {
    assert.deepEqual(multiplyUint32(0xd2511f53, 0), [0, 0]);
  });

  test("forms the largest product exactly", () => {
    // (2^32 - 1)^2 = 2^64 - 2^33 + 1.
    assert.deepEqual(multiplyUint32(0xffffffff, 0xffffffff), [0xfffffffe, 1]);
  });
});
