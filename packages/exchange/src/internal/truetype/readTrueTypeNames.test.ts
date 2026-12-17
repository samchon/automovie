import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeNames } from "./readTrueTypeNames";

/** One `name` record: platform, encoding, language, name ID and its string bytes. */
type NameRecord = readonly [number, number, number, number, readonly number[]];

describe("readTrueTypeNames", (): void => {
  test("prefers the US English Windows family and reads each licence record from its best platform", (): void => {
    const bytes: Uint8Array = names([
      [0, 0, 0, 1, [0, 0x55]],
      [3, 1, 0x040c, 1, [0, 0x46]],
      [3, 1, 0x0409, 1, [0, 0x45]],
      [1, 0, 0, 13, [0x4c]],
      [1, 0, 0, 14, [0xff]],
    ]);
    // The Macintosh Roman licence URL is not ASCII, so it is absent.
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(bytes)), {
      family: "E",
      licenseDescription: "L",
      licenseUrl: null,
    });
  });

  test("reads a table without the records as absent names", (): void => {
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(names([]))), {
      family: null,
      licenseDescription: null,
      licenseUrl: null,
    });
  });

  test("refuses a string that leaves the table", (): void => {
    const bytes: Uint8Array = names([[3, 1, 0x0409, 1, [0, 0x45]]]);
    assert.throws((): ReturnType<typeof readTrueTypeNames> => readTrueTypeNames(openTrueTypeBytes(bytes.subarray(0, -1), '"name" table')), {
      message: 'TrueType name string at byte 18 with length 2 lies outside the 19 "name" table bytes',
    });
  });
});

/** A format 0 `name` table holding the records' strings back to back. */
function names(records: readonly NameRecord[]): Uint8Array {
  const textOffset: number = 6 + records.length * 12;
  const bytes: Uint8Array = new Uint8Array(
    textOffset + records.reduce((sum: number, record: NameRecord): number => sum + record[4].length, 0),
  );
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(2, records.length);
  view.setUint16(4, textOffset);
  let relative: number = 0;
  records.forEach(([platform, encoding, language, id, text]: NameRecord, index: number): void => {
    const offset: number = 6 + index * 12;
    view.setUint16(offset, platform);
    view.setUint16(offset + 2, encoding);
    view.setUint16(offset + 4, language);
    view.setUint16(offset + 6, id);
    view.setUint16(offset + 8, text.length);
    view.setUint16(offset + 10, relative);
    bytes.set(text, textOffset + relative);
    relative += text.length;
  });
  return bytes;
}
