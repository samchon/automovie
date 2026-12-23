import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypePairAdjustments } from "./readTrueTypePairAdjustments";

const pair = (left: number, right: number): number => left * 65536 + right;

/** A coverage of format 1. */
const cover = (...glyphs: number[]): number[] => [1, glyphs.length, ...glyphs];

/** Pairs of one left glyph, with the vertical advance beside the horizontal one. */
function listed(left: number, right: number, value: number): number[] {
  return [
    1, 20, 0x000c, 0, 1, 12,
    // The set at byte 12, then the coverage at byte 20.
    1, right, value, 77, ...cover(left),
  ];
}

/** Lefts 1 and 2 against right class 1, which holds 3 to 5. Class 0 is adjusted for the lefts of class 1. */
function classed(): number[] {
  return [
    2, 24, 0x0004, 0, 32, 40, 2, 2,
    // Rows of left class 0 and 1, columns of right class 0 and 1.
    0, -40, 7, -60,
    ...cover(1, 2),
    // Class definition of format 1 from glyph 2, at byte 32.
    1, 2, 1, 1,
    // Class definition of format 2, at byte 40.
    2, 1, 3, 5, 1,
  ];
}

/** Words of a GPOS table whose scripts name lookups through one kern feature each. */
function gpos(scripts: readonly { tag: string; lookups: number[] }[], subtables: readonly number[][]): Uint8Array {
  const words: number[] = [1, 0, 0, 0, 0];
  const tag = (text: string): number[] => [
    text.charCodeAt(0) * 256 + text.charCodeAt(1), text.charCodeAt(2) * 256 + text.charCodeAt(3),
  ];
  const at = (): number => words.length * 2;
  words[2] = at();
  words.push(scripts.length);
  scripts.forEach(({ tag: name }, index: number): void => {
    words.push(...tag(name), 2 + scripts.length * 6 + index * 12);
  });
  // A default language system with one feature and no required one.
  scripts.forEach((_, index: number): void => { words.push(4, 0, 0, 0xffff, 1, index); });
  words[3] = at();
  const features: number = 2 + scripts.length * 6;
  words.push(scripts.length);
  let offset: number = features;
  for (const { lookups } of scripts) {
    words.push(...tag("kern"), offset);
    offset += 4 + lookups.length * 2;
  }
  for (const { lookups } of scripts) words.push(0, lookups.length, ...lookups);
  words[4] = at();
  words.push(subtables.length);
  offset = 2 + subtables.length * 2;
  for (const body of subtables) {
    words.push(offset);
    offset += 8 + body.length * 2;
  }
  for (const body of subtables) words.push(2, 0, 1, 8, ...body);
  const bytes: Uint8Array = new Uint8Array(words.length * 2);
  const view: DataView = new DataView(bytes.buffer);
  words.forEach((word: number, index: number): void => view.setUint16(index * 2, word & 0xffff));
  return bytes;
}

describe("readTrueTypePairAdjustments", (): void => {
  test("adds the lookups of one script and spells out classes for the given glyphs", (): void => {
    const bytes: Uint8Array = gpos([{ tag: "DFLT", lookups: [0, 1] }], [listed(1, 3, -5), classed()]);
    assert.deepEqual(
      readTrueTypePairAdjustments(openTrueTypeBytes(bytes), new Set([1, 2, 3, 4])),
      new Map([
        [pair(1, 3), -45], [pair(1, 4), -40],
        [pair(2, 1), 7], [pair(2, 2), 7], [pair(2, 3), -60], [pair(2, 4), -60],
      ]),
    );
  });

  test("lets the default script decide a pair, and a named one alone when asked", (): void => {
    const bytes: Uint8Array = gpos(
      [{ tag: "DFLT", lookups: [0] }, { tag: "latn", lookups: [1] }],
      [listed(1, 3, -5), listed(1, 3, -9)],
    );
    const glyphs: Set<number> = new Set([1, 3]);
    assert.deepEqual(readTrueTypePairAdjustments(openTrueTypeBytes(bytes), glyphs), new Map([[pair(1, 3), -5]]));
    assert.deepEqual(
      readTrueTypePairAdjustments(openTrueTypeBytes(bytes), glyphs, { script: "latn" }),
      new Map([[pair(1, 3), -9]]),
    );
    assert.equal(readTrueTypePairAdjustments(openTrueTypeBytes(bytes), glyphs, { script: "grek" }), null);
  });
});
