import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { rotateRight32 } from "./rotateRight32";

void test("moves the low bits to the top of the word", () => {
  assert.equal(rotateRight32(1, 1) >>> 0, 0x80000000);
  assert.equal(rotateRight32(0x12345678, 8) >>> 0, 0x78123456);
  assert.equal(rotateRight32(0x80000000, 31) >>> 0, 1);
});

void test("inverts a left rotation by the complementary count", () => {
  for (const bits of [2, 7, 13, 22, 25]) {
    const value = 0xdeadbeef;
    const left = ((value << bits) | (value >>> (32 - bits))) >>> 0;
    assert.equal(rotateRight32(left, bits) >>> 0, value);
  }
});
