import { assert, describe, test } from "../../../../../test/src/support/unit";
import { TrueTypeByteReader } from "./TrueTypeByteReader";
import { decodeTrueTypeFont } from "./decodeTrueTypeFont";
import { readTrueTypeGlyphOutline } from "./readTrueTypeGlyphOutline";
import { readTrueTypeKerning } from "./readTrueTypeKerning";
import { readTrueTypeNames } from "./readTrueTypeNames";

describe("TrueType table ownership", (): void => {
  test("confines a borrowed big-endian slice to its own byte span", (): void => {
    const all: Uint8Array = Uint8Array.of(9, 0xff, 0xfe, 0x41, 0x42, 0x43, 0x44, 8);
    const reader = new TrueTypeByteReader(all.subarray(1, 7));
    assert.equal(reader.u8(0, "byte"), 255);
    assert.equal(reader.i8(1, "byte"), -2);
    assert.equal(reader.u16(0, "word"), 65534);
    assert.equal(reader.i16(0, "word"), -2);
    const child: TrueTypeByteReader = reader.slice(2, 4, "tag table");
    assert.equal(child.tag(0, "tag"), "ABCD");
    assert.equal(child.u32(0, "tag"), 0x41424344);
    assert.throws(() => child.u16(3, "tail"), /tail.*outside.*4 tag table bytes/u);
  });

  test("distinguishes an admitted sfnt tag from an incomplete table inventory", (): void => {
    const bytes: Uint8Array = new Uint8Array(12);
    bytes.set(new TextEncoder().encode("true"));
    assert.throws(() => decodeTrueTypeFont(bytes), /missing required table "head"/u);
    bytes.set(new TextEncoder().encode("OTTO"));
    assert.throws(() => decodeTrueTypeFont(bytes), /CFF outlines/u);
  });

  test("prefers the US English family and retains the available independent licence records", (): void => {
    const records = [
      [0, 0, 0, 1, [0, 0x55]],
      [3, 1, 0x040c, 1, [0, 0x46]],
      [3, 1, 0x0409, 1, [0, 0x45]],
      [1, 0, 0, 13, [0x4c]],
      [1, 0, 0, 14, [0xff]],
    ] as const;
    const textOffset: number = 6 + records.length * 12;
    const bytes: Uint8Array = new Uint8Array(textOffset + 8);
    const view: DataView = new DataView(bytes.buffer);
    view.setUint16(2, records.length);
    view.setUint16(4, textOffset);
    let relative: number = 0;
    records.forEach(([platform, encoding, language, id, glyphs], index) => {
      const offset: number = 6 + index * 12;
      view.setUint16(offset, platform);
      view.setUint16(offset + 2, encoding);
      view.setUint16(offset + 4, language);
      view.setUint16(offset + 6, id);
      view.setUint16(offset + 8, glyphs.length);
      view.setUint16(offset + 10, relative);
      bytes.set(glyphs, textOffset + relative);
      relative += glyphs.length;
    });
    assert.deepEqual(readTrueTypeNames(new TrueTypeByteReader(bytes)), {
      family: "E", licenseDescription: "L", licenseUrl: null,
    });
    assert.throws(() => readTrueTypeNames(new TrueTypeByteReader(bytes.subarray(0, -1))), /name string.*outside/u);
  });

  test("adds horizontal pair values until an override and ignores excluded subtables", (): void => {
    const records: readonly (readonly [number, number])[] = [
      [1, -10], [1, 3], [0, 300], [3, 300], [5, 300], [9, -20], [1, 4],
    ];
    const bytes: Uint8Array = new Uint8Array(4 + records.length * 20);
    const view: DataView = new DataView(bytes.buffer);
    view.setUint16(2, records.length);
    records.forEach(([coverage, value], index) => {
      const start: number = 4 + index * 20;
      view.setUint16(start + 2, 20);
      view.setUint16(start + 4, coverage);
      view.setUint16(start + 6, 1);
      view.setUint16(start + 14, 2);
      view.setUint16(start + 16, 5);
      view.setInt16(start + 18, value);
    });
    assert.deepEqual(readTrueTypeKerning(new TrueTypeByteReader(bytes)), new Map([[131077, -16]]));
    assert.throws(() => readTrueTypeKerning(new TrueTypeByteReader(bytes.subarray(0, -1))), /kern subtable.*outside/u);
    view.setUint16(0, 1);
    assert.deepEqual(readTrueTypeKerning(new TrueTypeByteReader(bytes)), new Map());
  });

  test("reads signed deltas as a closed triangle and never crosses the glyph's loca extent", (): void => {
    const bytes: Uint8Array = new Uint8Array(29);
    const view: DataView = new DataView(bytes.buffer);
    view.setInt16(0, 1);
    view.setUint16(10, 2);
    bytes.set([1, 1, 1], 14);
    // On-curve points (0, 0), (4, 0), (0, 3) are encoded as signed deltas.
    view.setInt16(19, 4);
    view.setInt16(21, -4);
    view.setInt16(27, 3);
    const input: Parameters<typeof readTrueTypeGlyphOutline>[0] = {
      reader: new TrueTypeByteReader(bytes), glyf: 0, loca: [0, 29], glyph: 0,
      cache: new Map(),
    };
    const segments = readTrueTypeGlyphOutline(input);
    assert.deepEqual(segments, [[
      { start: [0, 0], control: [2, 0], end: [4, 0] },
      { start: [4, 0], control: [2, 1.5], end: [0, 3] },
      { start: [0, 3], control: [0, 1.5], end: [0, 0] },
    ]]);
    assert.equal(readTrueTypeGlyphOutline(input), segments);
    assert.throws(
      () => readTrueTypeGlyphOutline({ ...input, loca: [0, 28], cache: new Map() }),
      /glyph 0 reads byte 28.*loca span ending at byte 28/u,
    );
  });
});
