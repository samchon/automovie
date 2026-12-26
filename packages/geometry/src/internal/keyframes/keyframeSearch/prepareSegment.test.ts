import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSegment } from "./prepareSegment";

describe("prepareSegment", () => {
  for (const tie of ["next", "previous"] as const)
    test(`bounds bidirectional playback and repeat seeks with ${tie} ties`, () => {
      // Three.js Interpolant.evaluate (7817146e973c) scans up to two
      // neighbouring segments before bisecting the remaining range.
      const length: number = 4097;
      const probes: number[] = [];
      const read: ReturnType<typeof prepareSegment> = prepareSegment(
        length,
        (i: number): number => {
          probes.push(i);
          return i * (i + 1) / 2;
        },
        tie,
      );
      const middle: number = 2048;
      for (const offset of [-2, -1, 0, 1, 2]) {
        const target: number = middle + offset;
        const key: number = tie === "next" ? target : target + 1;
        const time: number = key * (key + 1) / 2;
        probes.length = 0;
        assert.equal(read(time, middle), target);
        // Two boundaries and at most two more probes in either direction.
        assert.ok(probes.length <= 4, `offset ${offset} read ${probes.length} keys`);
        assert.equal(new Set(probes).size, probes.length);
      }
      probes.length = 0;
      assert.equal(read(0.5, length - 2), 0);
      assert.ok(probes.length <= 2, "a wrap needs the old start and the first end");
      for (const hint of [1, length - 2]) {
        probes.length = 0;
        assert.equal(read(36.5, hint), 8);
        assert.ok(probes.length <= 4 + Math.ceil(Math.log2(length - 1)));
        assert.equal(new Set(probes).size, probes.length);
      }
    });

  for (const exactKey of ["previous", "next"] as const)
    test(`keeps the ${exactKey} owner at exact keys during repeated and out-of-order reads`, () => {
      for (const length of [63, 96]) {
        const keys = Array.from(
          { length },
          (_, i): number => (i * (i + 3)) / 8,
        );
        const read = prepareSegment(length, (i) => keys[i]!, exactKey);
        const complete = keys.flatMap((key) => [key - 0.0625, key, key + 0.0625]);
        const misplaced = [
          keys[31]!,
          keys[32]!,
          keys[32]! + 0.125,
          keys[31]!,
          keys[length - 1]! + 2,
          keys[0]! - 2,
          keys[32]!,
          keys[33]!,
          keys[32]! - 0.125,
          keys[32]! - 0.125,
        ];
        for (const time of [...complete, ...complete.slice().reverse(), ...misplaced]) {
          // A linear oracle picks the first upper key that owns this instant.
          const upper = keys.findIndex(
            (key, index) =>
              index > 0 && (time < key || (time === key && exactKey === "previous")),
          );
          const expected = upper === -1 ? length - 2 : upper - 1;
          assert.equal(read(time), expected, `${length} keys, at ${time}`);
        }
      }
    });
  test("bounds key fetches logarithmically even across arbitrary seeks", () => {
    const length = 256;
    let keyReads = 0;
    const read = prepareSegment(
      length,
      (index): number => {
        ++keyReads;
        return 4 * index;
      },
      "next",
    );
    const limit = Math.ceil(Math.log2(length - 1));
    for (const [time, slot] of [[1000, 250], [148, 37], [1020, 254], [-1, 0], [148.5, 37]] as const) {
      keyReads = 0;
      assert.equal(read(time), slot);
      assert.ok(keyReads <= limit, `seek at ${time} fetched ${keyReads} keys`);
    }
  });

  for (const exactKey of ["previous", "next"] as const)
    test(`answers as bisection does under every ${exactKey} hint`, () => {
      const length = 40;
      const keys = Array.from({ length }, (_, i): number => (i * (i + 5)) / 4);
      const read = prepareSegment(length, (i) => keys[i]!, exactKey);
      const times = [...keys.flatMap((key) => [key - 0.25, key, key + 0.25]), keys[0]! - 9, keys[length - 1]! + 9];
      for (const time of times)
        for (let hint = 0; hint <= length - 2; ++hint)
          assert.equal(read(time, hint), read(time), `hint ${hint} at ${time}`);
    });

  test("bisects under a hint outside the segment range without reading past the keys", () => {
    const length = 6;
    const keys = [0, 1, 2, 3, 4, 5];
    const read = prepareSegment(
      length,
      (index): number => {
        assert.ok(index >= 0 && index < length, `key ${index} read`);
        return keys[index]!;
      },
      "next",
    );
    for (const hint of [-1, length - 1, length + 7])
      for (const time of [-1, 0.5, 2, 4.5, 9])
        assert.equal(read(time, hint), read(time), `hint ${hint} at ${time}`);
  });

  test("reads at most four keys for a time in or just past the hinted segment", () => {
    // 240 keys at 30 Hz with four off-key reads per interval, as in #4698.
    const length = 240;
    let keyReads = 0;
    const read = prepareSegment(
      length,
      (index): number => {
        ++keyReads;
        return index / 30;
      },
      "previous",
    );
    let hint = 0;
    let hinted = 0;
    let bisected = 0;
    for (let k = 0; k + 1 < length; ++k)
      for (const share of [0.2, 0.4, 0.6, 0.8]) {
        const time = (k + share) / 30;
        keyReads = 0;
        hint = read(time, hint);
        hinted += keyReads;
        assert.ok(keyReads <= 4, `${keyReads} reads at ${time}`);
        keyReads = 0;
        assert.equal(read(time), hint);
        bisected += keyReads;
      }
    // Bisection reads about log2(239) keys per read; the hint reads two.
    assert.ok(hinted * 2 < bisected, `hinted ${hinted} vs bisected ${bisected}`);
  });

  test("ignores fractional and non-finite hints without indexing non-integer keys", () => {
    const length = 64;
    const keys = Array.from({ length }, (_, i) => i * 2);
    let reads = 0;
    const read = prepareSegment(
      length,
      (index): number => {
        assert.ok(Number.isInteger(index), `non-integer index ${index}`);
        assert.ok(index >= 0 && index < length, `out-of-range index ${index}`);
        ++reads;
        return keys[index]!;
      },
      "next",
    );
    const maxReads = Math.ceil(Math.log2(length)) + 5;
    for (const hint of [0.5, 12.75, NaN, Infinity, -Infinity]) {
      for (const time of [-1, 0, 1, 63, 125, 200]) {
        reads = 0;
        const actual = read(time, hint);
        assert.ok(reads <= maxReads, `hint ${hint} at ${time} did ${reads} reads`);
        assert.equal(actual, read(time));
      }
    }
  });
});
