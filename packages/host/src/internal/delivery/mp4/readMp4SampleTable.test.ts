import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writeMp4Box } from "../../test/mp4/writeMp4Box";
import { writeMp4Words } from "../../test/mp4/writeMp4Words";
import type { IMp4Sample } from "./IMp4Sample";
import type { IMp4SampleTable } from "./IMp4SampleTable";
import { readMp4SampleTable } from "./readMp4SampleTable";

const words: typeof writeMp4Words = writeMp4Words;
const box: typeof writeMp4Box = writeMp4Box;

/** Three samples of 2, 3 and 4 bytes. */
const SIZES: Buffer = box("stsz", words(0, 0, 3, 2, 3, 4));
/** All three in one chunk at byte 100. */
const PLACES: readonly Buffer[] = [
  box("stsc", words(0, 1, 1, 3, 1)),
  box("stco", words(0, 1, 100)),
];

describe("readMp4SampleTable", () => {
  test("Derive composition bounds from runs and evaluate independent track decoding", () => {
    for (const n of [8, 16]) {
      const table = read(
        box("stts", words(0, 2, 3, 2, n - 3, 5)),
        box("ctts", words(1 << 24, 4, 1, 4, 0, 0, n - 2, -6, 1, -20)),
        box("stsz", words(0, 4, n)),
        box("stsc", words(0, 1, 1, n, 1)), PLACES[1]!,
      );
      const samples = [...table];
      const times = samples.map((sample) => sample.compositionTime);
      assert.deepEqual(table.timing, {
        firstDts: 0, lastDts: samples.at(-1)!.decodeTime,
        firstCts: Math.min(...times), lastCts: Math.max(...times),
      });
    }
  });

  test("times each sample by its decode run and its signed composition offset", () => {
    const table: IMp4SampleTable = read(
      box("stts", words(0, 2, 2, 3, 1, 5)),
      box("ctts", words(1 << 24, 3, 1, 4, 1, -5, 1, 2)),
      SIZES,
      ...PLACES,
    );
    // Decode times 0, 3 and 6; the last sample lasts 5 ticks.
    assert.deepEqual(
      [...table].map(({ decodeTime, compositionTime }: IMp4Sample) => [
        decodeTime, compositionTime,
      ]),
      [[0, 4], [3, -2], [6, 8]],
    );
    assert.deepEqual(
      [table.count, table.duration, table.delta],
      [3, 11, null],
    );
  });

  test("ignores an empty run and composes at the decode time without offsets", () => {
    const table: IMp4SampleTable = read(
      box("stts", words(0, 3, 2, 4, 0, 0xffffffff, 1, 4)),
      SIZES,
      ...PLACES,
    );
    assert.deepEqual([table.duration, table.delta], [12, 4]);
    assert.deepEqual(
      [...table].map(({ compositionTime }: IMp4Sample): number => compositionTime),
      [0, 4, 8],
    );
  });

  test("places samples back to back in chunks of 32- and 64-bit offsets", () => {
    // Chunk 1 holds two samples and chunk 2 one: runs (1, 2) and (2, 1).
    const runs: Buffer = box("stsc", words(0, 2, 1, 2, 1, 2, 1, 1));
    for (const offsets of [
      box("stco", words(0, 2, 100, 50)),
      box("co64", words(0, 2, 0, 100, 0, 50)),
    ]) {
      const table = read(times(3), SIZES, runs, offsets);
      assert.deepEqual(
        [...table].map(
          ({ offset, size }: IMp4Sample) => [offset, size],
        ),
        [[100, 2], [102, 3], [50, 4]],
      );
      const first = table[Symbol.iterator]();
      assert.equal(first.next().value?.offset, 100);
      assert.deepEqual([...table].map(({ offset }) => offset), [100, 102, 50]);
      assert.equal(first.next().value?.offset, 102);
    }
    // An offset beyond 32 bits.
    assert.equal(
      [...read(times(3), SIZES, PLACES[0]!, box("co64", words(0, 1, 2, 7)))][0]!.offset,
      2 * 2 ** 32 + 7,
    );
  });

  test("reads one shared size and compact sizes of 4, 8 and 16 bits", () => {
    const cases: readonly [Buffer, number[]][] = [
      [box("stsz", words(0, 6, 3)), [6, 6, 6]],
      // The earlier size of a byte is in its high half; the last half is unused.
      [box("stz2", words(0, 4, 3), Buffer.from([0x23, 0x40])), [2, 3, 4]],
      [box("stz2", words(0, 8, 3), Buffer.from([2, 3, 200])), [2, 3, 200]],
      [box("stz2", words(0, 16, 3), Buffer.from("000200030400", "hex")), [2, 3, 1024]],
    ];
    for (const [sizes, expected] of cases)
      assert.deepEqual(
        [...read(times(3), sizes, ...PLACES)].map(({ size }: IMp4Sample): number => size),
        expected,
      );
    assert.throws(
      (): IMp4SampleTable =>
        read(times(3), box("stz2", words(0, 5, 3), Buffer.alloc(4)), ...PLACES),
      /5 bits/u,
    );
  });

  test("marks the listed sync samples, or every sample without a list", () => {
    function syncs(...boxes: Buffer[]): boolean[] {
      return [...read(times(3), SIZES, ...PLACES, ...boxes)].map(
        ({ sync }: IMp4Sample): boolean => sync,
      );
    }
    assert.deepEqual(syncs(), [true, true, true]);
    assert.deepEqual(syncs(box("stss", words(0, 2, 1, 3))), [true, false, true]);
    assert.deepEqual(syncs(box("stss", words(0, 0))), [false, false, false]);
  });

  test("refuses boxes that count or place different numbers of samples, naming both", () => {
    const cases: readonly [readonly Buffer[], RegExp][] = [
      [[times(4), SIZES, ...PLACES], /stts box times 4 samples, but the stsz box sizes 3/u],
      [[times(3), box("ctts", words(0, 1, 2, 0)), SIZES, ...PLACES], /ctts box offsets 2 samples of 3/u],
      [[times(3), SIZES, box("stsc", words(0, 1, 1, 2, 1)), PLACES[1]!], /places 2 of 3 samples/u],
      [[times(3), SIZES, box("stsc", words(0, 2, 2, 1, 1, 1, 3, 1)), PLACES[1]!], /stsc box does not count/u],
      [[times(3), SIZES, PLACES[0]!], /missing stco or co64/u],
      [[box("stts", words(0, 2, 2, 4)), SIZES, ...PLACES], /stts box is short/u],
    ];
    for (const [boxes, reason] of cases)
      assert.throws((): IMp4SampleTable => read(...boxes), reason);
  });
});

function times(count: number): Buffer {
  return box("stts", words(0, 1, count, 1));
}

function read(...boxes: Buffer[]): IMp4SampleTable {
  const bytes: Buffer = Buffer.concat(boxes);
  return readMp4SampleTable(bytes, {
    type: "stbl",
    start: 0,
    end: bytes.length,
  });
}
