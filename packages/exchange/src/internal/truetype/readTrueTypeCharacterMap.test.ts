import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeCharacterMap } from "./readTrueTypeCharacterMap";

describe("readTrueTypeCharacterMap", (): void => {
  test("reads consecutive supplementary code points from a format 12 group", (): void => {
    const reader: ITrueTypeBytes = cmap([[3, 10, format12([[0x1f4a1, 0x1f4a2, 1]])]]);
    assert.deepEqual([...readTrueTypeCharacterMap(reader, 3)], [
      [0x1f4a1, 1],
      [0x1f4a2, 2],
    ]);
    assert.throws((): ReturnType<typeof readTrueTypeCharacterMap> => readTrueTypeCharacterMap(reader, 2), {
      message: "TrueType cmap maps U+1F4A2 to glyph 2, past the font's 2 glyphs",
    });
  });

  test("refuses a format 12 group that decreases or passes U+10FFFF", (): void => {
    for (const [first, last] of [
      [0x42, 0x41],
      [0x10fffe, 0x110000],
    ] as const)
      assert.throws((): ReturnType<typeof readTrueTypeCharacterMap> => readTrueTypeCharacterMap(cmap([[0, 4, format12([[first, last, 1]])]]), 9), {
        message: `TrueType cmap format 12 group 0 spans ${first} to ${last}, not an increasing range within U+10FFFF`,
      });
  });

  test("reads format 4 deltas and glyph-array ranges in code-point order, without glyph zero or U+FFFF", (): void => {
    const reader: ITrueTypeBytes = cmap([
      [
        3,
        1,
        format4(
          [
            { start: 0x61, end: 0x61, delta: 0, range: true },
            { start: 0x41, end: 0x43, delta: -0x40, range: false },
            { start: 0xffff, end: 0xffff, delta: 1, range: false },
          ],
          [3],
        ),
      ],
    ]);
    // U+0043 wraps to glyph 3 by its delta; U+FFFF is never mapped.
    assert.deepEqual([...readTrueTypeCharacterMap(reader, 4)], [
      [0x41, 1],
      [0x42, 2],
      [0x43, 3],
      [0x61, 3],
    ]);
  });

  test("prefers a Unicode format 12 subtable and skips non-Unicode encodings", (): void => {
    const reader: ITrueTypeBytes = cmap([
      [1, 0, format12([[0x41, 0x41, 2]])],
      [3, 1, format4([{ start: 0x41, end: 0x41, delta: -0x40, range: false }], [])],
      [0, 3, format12([[0x41, 0x41, 3]])],
    ]);
    assert.deepEqual([...readTrueTypeCharacterMap(reader, 4)], [[0x41, 3]]);
  });

  test("refuses a map without a Unicode subtable and a format 4 segment count that is not even", (): void => {
    assert.throws((): ReturnType<typeof readTrueTypeCharacterMap> => readTrueTypeCharacterMap(cmap([[1, 0, format12([[0x41, 0x41, 1]])]]), 2), {
      message:
        "TrueType cmap has no Unicode subtable of format 4 or 12 (platform 0, or platform 3 encoding 1 or 10)",
    });
    const odd: Uint8Array = format4([{ start: 0x41, end: 0x41, delta: 0, range: false }], []);
    new DataView(odd.buffer).setUint16(6, 3, false);
    assert.throws((): ReturnType<typeof readTrueTypeCharacterMap> => readTrueTypeCharacterMap(cmap([[3, 1, odd]]), 2), {
      message: "TrueType cmap format 4 segCountX2 must be positive and even.",
    });
  });

  test("confines reads to the subtable's declared length", (): void => {
    const table: Uint8Array = format12([[0x41, 0x41, 1]]);
    new DataView(table.buffer).setUint32(4, 27, false);
    assert.throws((): ReturnType<typeof readTrueTypeCharacterMap> => readTrueTypeCharacterMap(cmap([[3, 10, table]]), 3), {
      message: "TrueType cmap format 12 groups at byte 16 with length 12 lies outside the 27 cmap format 12 bytes",
    });
  });
});

/** A `cmap` table of encoding records followed by their subtables. */
function cmap(records: readonly (readonly [platform: number, encoding: number, table: Uint8Array])[]): ITrueTypeBytes {
  const header: number = 4 + records.length * 8;
  const bytes: Uint8Array = new Uint8Array(header + records.reduce((sum: number, [, , table]: (typeof records)[number]): number => sum + table.length, 0));
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(2, records.length, false);
  let offset: number = header;
  records.forEach(([platform, encoding, table]: (typeof records)[number], index: number): void => {
    view.setUint16(4 + index * 8, platform, false);
    view.setUint16(6 + index * 8, encoding, false);
    view.setUint32(8 + index * 8, offset, false);
    bytes.set(table, offset);
    offset += table.length;
  });
  return openTrueTypeBytes(bytes, "cmap");
}

/** A format 12 subtable of `[first, last, glyph]` groups. */
function format12(groups: readonly (readonly [number, number, number])[]): Uint8Array {
  const bytes: Uint8Array = new Uint8Array(16 + groups.length * 12);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(0, 12, false);
  view.setUint32(4, bytes.length, false);
  view.setUint32(12, groups.length, false);
  groups.forEach(([first, last, glyph]: (typeof groups)[number], index: number): void => {
    view.setUint32(16 + index * 12, first, false);
    view.setUint32(20 + index * 12, last, false);
    view.setUint32(24 + index * 12, glyph, false);
  });
  return bytes;
}

/**
 * A format 4 subtable. A ranged segment reads the glyph array from its first
 * entry onward; the others map by delta alone.
 */
function format4(
  segments: readonly { start: number; end: number; delta: number; range: boolean }[],
  glyphIds: readonly number[],
): Uint8Array {
  const count: number = segments.length;
  const ends: number = 14;
  const starts: number = ends + count * 2 + 2;
  const deltas: number = starts + count * 2;
  const ranges: number = deltas + count * 2;
  const array: number = ranges + count * 2;
  const bytes: Uint8Array = new Uint8Array(array + glyphIds.length * 2);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(0, 4, false);
  view.setUint16(2, bytes.length, false);
  view.setUint16(6, count * 2, false);
  segments.forEach((segment: (typeof segments)[number], index: number): void => {
    view.setUint16(ends + index * 2, segment.end, false);
    view.setUint16(starts + index * 2, segment.start, false);
    view.setInt16(deltas + index * 2, segment.delta, false);
    // idRangeOffset counts bytes from its own slot to the glyph array.
    if (segment.range) view.setUint16(ranges + index * 2, array - (ranges + index * 2), false);
  });
  glyphIds.forEach((glyph: number, index: number): void => view.setUint16(array + index * 2, glyph, false));
  return bytes;
}
