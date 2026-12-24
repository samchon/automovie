import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { mixSeed } from "./mixSeed";

describe("mixSeed", () => {
  test("mixes the low word as lowbias32 does, reckoned in whole numbers", () => {
    const word: bigint = 2n ** 32n;
    // hash-prospector: x ^= x >> 16; x *= 0x7feb352d; x ^= x >> 15; x *= 0x846ca68b; x ^= x >> 16.
    const lowbias32 = (start: bigint): bigint => {
      let x: bigint = start;
      x ^= x / 2n ** 16n;
      x = (x * 0x7feb352dn) % word;
      x ^= x / 2n ** 15n;
      x = (x * 0x846ca68bn) % word;
      return x ^ (x / 2n ** 16n);
    };
    for (const [seed, salt] of [[12_345, 7], [0, 0], [1, 0], [2 ** 32 - 1, 0], [2 ** 31, 2 ** 32 - 1]] as const)
      assert.equal(BigInt(mixSeed(seed, salt)), lowbias32(BigInt(seed) ^ BigInt(salt)), `${seed} with ${salt}`);
  });

  test("returns an unsigned 32-bit integer that depends on seed and salt", () => {
    const value: number = mixSeed(12345, 7);
    assert.ok(Number.isInteger(value) && value >= 0 && value < 2 ** 32);
    assert.notEqual(mixSeed(12345, 8), value);
    assert.notEqual(mixSeed(12346, 7), value);
  });

  test("keeps seeds 2^32 apart distinct through the high word", () => {
    // Without the high word both seeds share their low 32 bits.
    assert.notEqual(mixSeed(5, 0), mixSeed(5 + 2 ** 32, 0));
    assert.notEqual(mixSeed(0, 0), mixSeed(2 ** 40, 0));
  });

  test("truncates a fractional seed toward zero", () => {
    assert.equal(mixSeed(3.9, 11), mixSeed(3, 11));
    assert.equal(mixSeed(-3.9, 11), mixSeed(-3, 11));
  });

  test("avalanches a one-bit change into about half the output bits", () => {
    let flipped: number = 0;
    for (let seed: number = 0; seed < 256; seed++) {
      let x: number = (mixSeed(seed, 0) ^ mixSeed(seed ^ 1, 0)) >>> 0;
      while (x) {
        flipped += x & 1;
        x >>>= 1;
      }
    }
    // 256 pairs of 32 bits average 16 flips each for a good mixer.
    const mean: number = flipped / 256;
    assert.ok(mean > 14 && mean < 18, `${mean}`);
  });
});
