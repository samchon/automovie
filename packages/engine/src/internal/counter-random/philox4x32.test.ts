import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyUint32 } from "./multiplyUint32";
import { philox4x32 } from "./philox4x32";

describe("multiplyUint32", (): void => {
  test("splits the exact 64-bit product into high and low words", (): void => {
    // (2^32 − 1)² = 0xfffffffe_00000001.
    assert.deepEqual(multiplyUint32(0xffffffff, 0xffffffff), [0xfffffffe, 1]);
    assert.deepEqual(multiplyUint32(0x10000, 0x10000), [1, 0]);
    assert.deepEqual(multiplyUint32(0xd2511f53, 0), [0, 0]);
  });
});

describe("philox4x32", (): void => {
  // Known-answer vectors of Random123 (kat_vectors, philox4x32 10 rounds).
  test("matches the Random123 known answers", (): void => {
    assert.deepEqual(philox4x32([0, 0, 0, 0], [0, 0]), [0x6627e8d5, 0xe169c58d, 0xbc57ac4c, 0x9b00dbd8]);
    assert.deepEqual(
      philox4x32([0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff], [0xffffffff, 0xffffffff]),
      [0x408f276d, 0x41c83b0e, 0xa20bc7c6, 0x6d5451fd],
    );
    assert.deepEqual(
      philox4x32([0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344], [0xa4093822, 0x299f31d0]),
      [0xd16cfe09, 0x94fdcceb, 0x5001e420, 0x24126ea1],
    );
  });

  test("converts each input word to an unsigned 32-bit integer", (): void => {
    assert.deepEqual(philox4x32([-1, -1, -1, -1], [-1, -1]), philox4x32([0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff], [0xffffffff, 0xffffffff]));
  });
});
