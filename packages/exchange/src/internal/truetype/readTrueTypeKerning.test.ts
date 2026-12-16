import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeKerning } from "./readTrueTypeKerning";

describe("readTrueTypeKerning", (): void => {
  /** One format 0 subtable per `[coverage, value]`, each kerning glyphs 2 and 5. */
  function kern(subtables: readonly (readonly [number, number])[]): Uint8Array {
    const bytes: Uint8Array = new Uint8Array(4 + subtables.length * 20);
    const view: DataView = new DataView(bytes.buffer);
    view.setUint16(2, subtables.length);
    subtables.forEach(([coverage, value]: (typeof subtables)[number], index: number): void => {
      const start: number = 4 + index * 20;
      view.setUint16(start + 2, 20);
      view.setUint16(start + 4, coverage);
      view.setUint16(start + 6, 1);
      view.setUint16(start + 14, 2);
      view.setUint16(start + 16, 5);
      view.setInt16(start + 18, value);
    });
    return bytes;
  }

  test("adds horizontal pair values until an override and ignores minimum, cross-stream and other formats", (): void => {
    // Coverage bits: 1 horizontal, 2 minimum, 4 cross-stream, 8 override, high byte the format.
    const bytes: Uint8Array = kern([
      [1, -10],
      [1, 3],
      [0, 300],
      [3, 300],
      [5, 300],
      [9, -20],
      [1, 4],
      [0x0201, 300],
    ]);
    assert.deepEqual(readTrueTypeKerning(openTrueTypeBytes(bytes)), new Map([[2 * 65536 + 5, -16]]));
  });

  test("reads the Apple version 1.0 table as no pairs", (): void => {
    const bytes: Uint8Array = kern([[1, -10]]);
    new DataView(bytes.buffer).setUint16(0, 1);
    assert.deepEqual(readTrueTypeKerning(openTrueTypeBytes(bytes)), new Map());
  });

  test("refuses a subtable that leaves the table", (): void => {
    const bytes: Uint8Array = kern([[1, -10]]).subarray(0, -1);
    assert.throws((): ReturnType<typeof readTrueTypeKerning> => readTrueTypeKerning(openTrueTypeBytes(bytes, '"kern" table')), {
      message: 'TrueType kern subtable at byte 4 with length 20 lies outside the 23 "kern" table bytes',
    });
  });
});
