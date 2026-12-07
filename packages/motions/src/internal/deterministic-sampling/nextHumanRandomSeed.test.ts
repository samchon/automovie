import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import { independentHumanRandomBits } from "./independentHumanRandomBits";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";
import { nextHumanRandomSeed } from "./nextHumanRandomSeed";

import { HUMAN_RANDOM_SEEDS_DEFAULT_SEED } from "./HUMAN_RANDOM_SEEDS_DEFAULT_SEED";
describe("nextHumanRandomSeed", () => {
  test("draws 30 bits (2^29 < 10^9 <= 2^30), rejects at or above 10^9, and shifts onto [1, 10^9]", () => {
    let state: IHumanRandomSeedsState = createHumanRandomSeeds(19780503);
    for (let k: number = 0; k < 200; ++k) {
      let u: IHumanRandomDrawn = independentHumanRandomBits(state, 30);
      while (u.value >= 1000000000) u = independentHumanRandomBits(u.state, 30);
      const seed: IHumanRandomDrawn = nextHumanRandomSeed(state);
      assert.equal(seed.value, u.value + 1);
      assert.deepEqual(seed.state, u.state);
      state = seed.state;
    }
  });

  test("spreads its seeds uniformly over [1, 10^9]: the mean of 2000 lies within 5% of 5e8", () => {
    let state: IHumanRandomSeedsState = createHumanRandomSeeds(12345);
    let sum: number = 0;
    for (let k: number = 0; k < 2000; ++k) {
      const seed: IHumanRandomDrawn = nextHumanRandomSeed(state);
      assert.ok(seed.value >= 1 && seed.value <= 1000000000);
      sum += seed.value;
      state = seed.state;
    }
    assert.ok(Math.abs(sum / 2000 - 5e8) < 2.5e7);
  });
});

/**
 * `HumanRandomSeeds` is OMPL's seed generator (`RNGSeedGenerator`): a
 * `ranlux24_base` seeded once with the first seed, from which each generator
 * draws its local seed by `uniform_int_distribution<>(1, 1000000000)`, both as
 * libc++ implements them.
 *
 * Scenarios:
 *
 * 1. The reference engine written from the standard gives the standard's 10000th
 *    output of a default-constructed `ranlux24_base`, 7937952.
 * 2. Seeded with the default seed, the generator's first 200 seeds are the
 *    reference distribution's.
 * 3. Seeded with 12345 the same; every seed lies in [1, 10^9].
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines deterministic seeded ranlux24_base distribution behavior against the standard's reference engine.
 * @evidence contracts/development/testing.md#behavioral-verification Compares the seed generator at its default and another first seed against a standalone reference implementation over 200 draws.
 * @evidence contracts/development/testing.md#independent-expectations The reference engine's 10000th output is 7937952. Both sequences stay in [1, 10^9].
 */
describe("nextHumanRandomSeed reference", () => {
  /**
   * The C++ standard's `ranlux24_base`,
   * `subtract_with_carry_engine<uint_fast32_t, 24, 10, 24>`, written from the
   * standard's definition ([rand.eng.sub]): seeded by
   * `linear_congruential_engine<uint_fast32_t, 40014, 0, 2147483563>` from the
   * seed, the default seed 19780503 for a seed of zero, each word that engine's
   * output modulo 2^24, the carry set when the last word is zero; each draw `Y =
   * x(i − 10) − x(i − 24) − c`, the carry `Y < 0`, the word `Y mod 2^24`.
   */
  function reference(seed: number): () => number {
    const m: number = 2147483563;
    let x: number = (seed === 0 ? 19780503 : seed) % m;
    if (x === 0) x = 1;
    const words: number[] = [];
    for (let i: number = 0; i < 24; ++i) {
      x = (40014 * x) % m;
      words.push(x % 16777216);
    }
    let carry: number = words[23] === 0 ? 1 : 0;
    let i: number = 0;
    return (): number => {
      const y: number = words[(i + 14) % 24]! - words[i]! - carry;
      carry = y < 0 ? 1 : 0;
      words[i] = ((y % 16777216) + 16777216) % 16777216;
      const out: number = words[i]!;
      i = (i + 1) % 24;
      return out;
    };
  }

  /**
   * Libc++'s `uniform_int_distribution<int>(1, 1000000000)` over `ranlux24_base`:
   * the range needs 30 bits, drawn as two 15-bit halves of two words, high half
   * first, a value of 10^9 or more rejected and drawn again.
   */
  function seeds(draw: () => number): () => number {
    return (): number => {
      for (;;) {
        const high: number = draw() & 32767;
        const low: number = draw() & 32767;
        const u: number = high * 32768 + low;
        if (u < 1000000000) return u + 1;
      }
    };
  }

  test("draws the seeds the standard ranlux24_base and libc++ distribution give", () => {
    // 1. The reference engine.
    const engine: () => number = reference(HUMAN_RANDOM_SEEDS_DEFAULT_SEED);
    let last: number = 0;
    for (let k: number = 0; k < 10000; ++k) last = engine();
    assert.deepStrictEqual(last, 7937952, "the standard's 10000th output");

    // 2 and 3. The seeds.
    function agree(first: number): boolean {
      let state: IHumanRandomSeedsState = createHumanRandomSeeds(first);
      const expected: () => number = seeds(reference(first));
      return Array.from({ length: 200 }, (): boolean => {
        const next = nextHumanRandomSeed(state);
        state = next.state;
        const value = next.value;
        return value === expected() && value >= 1 && value <= 1000000000;
      }).every((ok: boolean): boolean => ok);
    }
    assert.ok(agree(HUMAN_RANDOM_SEEDS_DEFAULT_SEED) && agree(12345), "the default and another seed's sequences");
  });
});
