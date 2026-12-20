import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { mixSeed } from "./mixSeed";

describe("mixSeed", () => {
  test("keeps the published mix of seed 12345 with salt 7", () => {
    // A pinned value: any change to the mix reseeds every seeded draw.
    assert.equal(mixSeed(12_345, 7), 2_856_422_185);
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
