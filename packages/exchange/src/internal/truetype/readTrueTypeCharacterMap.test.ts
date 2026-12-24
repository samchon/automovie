import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFont } from "@automovie/interface";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeCharacterMap } from "./readTrueTypeCharacterMap";

/** Entries of a map and the paths of what it tells. */
function read(reader: ITrueTypeBytes, glyphCount: number): { entries: [number, number][]; paths: string[] } {
  const findings: IAutoMovieFont.IFinding[] = [];
  const entries: [number, number][] = [...readTrueTypeCharacterMap(reader, glyphCount, findings)];
  return { entries, paths: findings.map(({ path }): string => path) };
}

describe("readTrueTypeCharacterMap", (): void => {
  test("reads consecutive supplementary code points from a format 12 group", (): void => {
    const reader: ITrueTypeBytes = cmap([[3, 10, format12([[0x1f4a1, 0x1f4a2, 1]])]]);
    assert.deepEqual(read(reader, 3), { entries: [[0x1f4a1, 1], [0x1f4a2, 2]], paths: [] });
    // A font of two glyphs has none for the second code point.
    assert.deepEqual(read(reader, 2), { entries: [[0x1f4a1, 1]], paths: ["cmap"] });
  });

  test("leaves out a format 12 group that decreases and the code points past U+10FFFF", (): void => {
    assert.deepEqual(read(cmap([[0, 4, format12([[0x42, 0x41, 1], [0x50, 0x50, 3]])]]), 9), {
      entries: [[0x50, 3]],
      paths: ["cmap"],
    });
    assert.deepEqual(read(cmap([[0, 4, format12([[0x10fffe, 0x110000, 1]])]]), 9), {
      entries: [[0x10fffe, 1], [0x10ffff, 2]],
      paths: ["cmap"],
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
    assert.deepEqual(read(reader, 4), {
      entries: [[0x41, 1], [0x42, 2], [0x43, 3], [0x61, 3]],
      paths: [],
    });
  });

  test("leaves out the code points of a format 4 segment that lead to no glyph", (): void => {
    const reader: ITrueTypeBytes = cmap([
      [
        3,
        1,
        format4(
          [
            // Glyphs 1 to 3 of a font of two.
            { start: 0x41, end: 0x43, delta: -0x40, range: false },
            // The array ends after the first code point.
            { start: 0x61, end: 0x62, delta: 0, range: true },
            { start: 0x72, end: 0x71, delta: 0, range: false },
          ],
          [1],
        ),
      ],
    ]);
    assert.deepEqual(read(reader, 2), { entries: [[0x41, 1], [0x61, 1]], paths: ["cmap", "cmap", "cmap"] });
  });

  test("prefers a Unicode format 12 subtable and skips non-Unicode encodings", (): void => {
    const reader: ITrueTypeBytes = cmap([
      [1, 0, format12([[0x41, 0x41, 2]])],
      [3, 1, format4([{ start: 0x41, end: 0x41, delta: -0x40, range: false }], [])],
      [0, 3, format12([[0x41, 0x41, 3]])],
    ]);
    assert.deepEqual(read(reader, 4), { entries: [[0x41, 3]], paths: [] });
  });

  test("takes format 4 where the subtable of format 12 breaks off", (): void => {
    const reader: ITrueTypeBytes = cmap([
      [3, 1, format4([{ start: 0x41, end: 0x41, delta: -0x40, range: false }], [])],
      [3, 10, format12([]).subarray(0, 8)],
    ]);
    assert.deepEqual(read(reader, 4), { entries: [[0x41, 1]], paths: ["cmap"] });
  });

  test("refuses a map without a Unicode subtable and reads an odd format 4 segCountX2 as the even one below", (): void => {
    assert.throws((): ReturnType<typeof read> => read(cmap([[1, 0, format12([[0x41, 0x41, 1]])]]), 2), {
      message:
        "TrueType cmap has no readable Unicode subtable of format 4 or 12 (platform 0, or platform 3 encoding 1 or 10)",
    });
    const odd: Uint8Array = format4([{ start: 0x41, end: 0x41, delta: -0x40, range: false }], []);
    new DataView(odd.buffer).setUint16(6, 3, false);
    assert.deepEqual(read(cmap([[3, 1, odd]]), 2), { entries: [[0x41, 1]], paths: ["cmap"] });
  });

  test("reads the groups past a length that is stated too short, and those that the table holds", (): void => {
    const table: Uint8Array = format12([[0x41, 0x41, 1]]);
    new DataView(table.buffer).setUint32(4, 27, false);
    assert.deepEqual(read(cmap([[3, 10, table]]), 3), { entries: [[0x41, 1]], paths: ["cmap"] });
    const cut: Uint8Array = format12([[0x41, 0x41, 1], [0x42, 0x42, 2]]).subarray(0, -1);
    assert.deepEqual(read(cmap([[3, 10, cut]]), 3), { entries: [[0x41, 1]], paths: ["cmap"] });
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
