import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { chooseTrueTypeName } from "./chooseTrueTypeName";
import type { IAutoMovieFont } from "@automovie/interface";
import { readTrueTypeNames } from "./readTrueTypeNames";

/** One `name` record: platform, encoding, language, name ID and its string bytes. */
type NameRecord = readonly [number, number, number, number, readonly number[]];

describe("readTrueTypeNames", (): void => {
  test("reads every record with its language and chooses the wanted one", (): void => {
    const bytes: Uint8Array = names([
      [0, 0, 0, 1, [0, 0x55]],
      [3, 1, 0x040c, 1, [0, 0x46]],
      [3, 1, 0x0409, 1, [0, 0x45]],
      [1, 0, 0, 13, [0x4c]],
      [1, 0, 0, 14, [0xff]],
    ]);
    const read: IAutoMovieFont.IName[] = readTrueTypeNames(openTrueTypeBytes(bytes), []);
    assert.deepEqual(read, [
      { id: 1, language: "und", text: "U" },
      { id: 1, language: "fr-FR", text: "F" },
      { id: 1, language: "en-US", text: "E" },
      { id: 13, language: "en", text: "L" },
      // 0xFF is the caron in Macintosh Roman.
      { id: 14, language: "en", text: "\u02c7" },
    ]);
    assert.equal(chooseTrueTypeName(read, 1), "U");
    assert.equal(chooseTrueTypeName(read, 1, ["ko", "EN"]), "E");
    assert.equal(chooseTrueTypeName(read, 1, ["fr-FR"]), "F");
    assert.equal(chooseTrueTypeName(read, 16), null);
  });

  test("reads a Korean name in Unicode and in its Windows code page", (): void => {
    const bytes: Uint8Array = names([
      [3, 1, 0x0412, 1, [0xae, 0x00]],
      [3, 5, 0x0412, 16, [0xb1, 0xdb]],
      // Johab has no decoder.
      [3, 6, 0x0412, 1, [0x8b, 0x69]],
    ]);
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(bytes), []), [
      { id: 1, language: "ko-KR", text: "\uae00" },
      { id: 16, language: "ko-KR", text: "\uae00" },
    ]);
  });

  test("takes a language from the tags of the table itself", (): void => {
    // One record of language 0x8000 and one tag "ko", both in the storage at byte 24.
    const bytes: Uint8Array = Uint8Array.of(
      0, 1, 0, 1, 0, 24, 0, 0, 0, 4, 0x80, 0, 0, 1, 0, 2, 0, 0,
      0, 1, 0, 4, 0, 2, 0xae, 0, 0, 0x6b, 0, 0x6f,
    );
    const findings: IAutoMovieFont.IFinding[] = [];
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(bytes), findings), [{ id: 1, language: "ko", text: "\uae00" }]);
    assert.deepEqual(findings, []);
    // Without the end of its tag the language is unknown, and the name stays.
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(bytes.subarray(0, -1), "name"), findings), [
      { id: 1, language: "und", text: "\uae00" },
    ]);
    assert.deepEqual(findings.map(({ path }): string => path), ["name"]);
  });

  test("reads a table without the records as absent names", (): void => {
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(names([])), []), []);
  });

  test("leaves out a name whose text leaves the table", (): void => {
    const findings: IAutoMovieFont.IFinding[] = [];
    const bytes: Uint8Array = names([
      [3, 1, 0x0409, 1, [0, 0x45]],
      [3, 1, 0x0409, 2, [0, 0x46]],
    ]);
    assert.deepEqual(readTrueTypeNames(openTrueTypeBytes(bytes.subarray(0, -1), "name"), findings), [
      { id: 1, language: "en-US", text: "E" },
    ]);
    assert.deepEqual(findings.map(({ path }): string => path), ["name"]);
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
