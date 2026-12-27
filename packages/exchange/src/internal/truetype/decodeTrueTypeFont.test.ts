import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFont } from "@automovie/interface";

import { decodeTrueTypeFont } from "./decodeTrueTypeFont";

/** Big-endian table bytes written by `fill`. */
function table(length: number, fill: (view: DataView, bytes: Uint8Array) => void): Uint8Array {
  const bytes: Uint8Array = new Uint8Array(length);
  fill(new DataView(bytes.buffer), bytes);
  return bytes;
}

/**
 * The tables of a two-glyph font: glyph 0 is empty and glyph 1, mapped from
 * U+0041 and U+0042, is the on-curve triangle (0, 0), (4, 0), (0, 3).
 */
function tables(): Record<string, Uint8Array> {
  return {
    head: table(54, (view: DataView): void => {
      view.setUint32(12, 0x5f0f3cf5);
      view.setUint16(18, 1000);
    }),
    hhea: table(36, (view: DataView): void => {
      view.setInt16(4, 800);
      view.setInt16(6, -200);
      view.setInt16(8, 90);
      view.setUint16(34, 1);
    }),
    maxp: table(6, (view: DataView): void => view.setUint16(4, 2)),
    // One full metric; glyph 1 repeats its advance.
    hmtx: table(6, (view: DataView): void => view.setUint16(0, 500)),
    // Short offsets, halved: glyph 0 empty, glyph 1 from byte 0 to 30.
    loca: table(6, (view: DataView): void => view.setUint16(4, 15)),
    glyf: table(30, (view: DataView, bytes: Uint8Array): void => {
      view.setInt16(0, 1);
      view.setUint16(10, 2);
      bytes.set([1, 1, 1], 14);
      view.setInt16(19, 4);
      view.setInt16(21, -4);
      view.setInt16(27, 3);
    }),
    // One Windows UCS-4 record and format 12 groups U+0041 -> 1 and U+0042 -> 1.
    cmap: table(52, (view: DataView): void => {
      view.setUint16(2, 1);
      view.setUint16(4, 3);
      view.setUint16(6, 10);
      view.setUint32(8, 12);
      view.setUint16(12, 12);
      view.setUint32(16, 40);
      view.setUint32(24, 2);
      for (const [index, codePoint] of [0x41, 0x42].entries()) {
        view.setUint32(28 + index * 12, codePoint);
        view.setUint32(32 + index * 12, codePoint);
        view.setUint32(36 + index * 12, 1);
      }
    }),
    // One horizontal format 0 pair, glyph 1 then glyph 1, of -50.
    kern: table(24, (view: DataView): void => {
      view.setUint16(2, 1);
      view.setUint16(6, 20);
      view.setUint16(8, 1);
      view.setUint16(10, 1);
      view.setUint16(18, 1);
      view.setUint16(20, 1);
      view.setInt16(22, -50);
    }),
    "OS/2": table(10, (view: DataView): void => view.setUint16(8, 4)),
  };
}

/** An sfnt with a version and its tables after the directory, to stand at a byte of its file. */
function sfnt(entries: Record<string, Uint8Array>, version: number = 0x00010000, base: number = 0): Uint8Array {
  const names: string[] = Object.keys(entries);
  let offset: number = 12 + names.length * 16;
  const records: IFontTable[] = names.map((name: string): IFontTable => {
    const record: IFontTable = { name, offset, bytes: entries[name]! };
    offset += Math.ceil(record.bytes.length / 4) * 4;
    return record;
  });
  const bytes: Uint8Array = new Uint8Array(offset);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint32(0, version);
  view.setUint16(4, names.length);
  records.forEach((record: IFontTable, index: number): void => {
    const at: number = 12 + index * 16;
    for (let char: number = 0; char < 4; ++char) bytes[at + char] = record.name.charCodeAt(char);
    view.setUint32(at + 8, base + record.offset);
    view.setUint32(at + 12, record.bytes.length);
    bytes.set(record.bytes, record.offset);
  });
  return bytes;
}

describe("decodeTrueTypeFont", (): void => {
  test("decodes metrics, mapped outlines with their advances, kerning by code point, fsType and absent names", (): void => {
    const triangle: IAutoMovieFont["glyphs"][number]["contours"][number] = [
      { start: [0, 0], control: [2, 0], end: [4, 0] },
      { start: [4, 0], control: [2, 1.5], end: [0, 3] },
      { start: [0, 3], control: [0, 1.5], end: [0, 0] },
    ];
    const font: IAutoMovieFont = decodeTrueTypeFont(sfnt(tables()));
    assert.deepEqual(font, {
      unitsPerEm: 1000,
      ascender: 800,
      descender: -200,
      lineGap: 90,
      glyphs: [
        { codePoint: 0x41, advance: 500, contours: [triangle] },
        { codePoint: 0x42, advance: 500, contours: [triangle] },
      ],
      kerning: [
        { left: 0x41, right: 0x41, value: -50 },
        { left: 0x41, right: 0x42, value: -50 },
        { left: 0x42, right: 0x41, value: -50 },
        { left: 0x42, right: 0x42, value: -50 },
      ],
      fsType: 4,
      names: { family: null, licenseDescription: null, licenseUrl: null },
    });
    // Glyphs sharing one outline still get their own segment arrays.
    assert.notEqual(font.glyphs[0]!.contours[0], font.glyphs[1]!.contours[0]);
  });

  test("places a glyph by the bearing of its full metric or of the list behind them, and tells a list cut off", (): void => {
    const left = (metrics: number, hmtx: readonly number[]): [number, string[]] => {
      const entries: Record<string, Uint8Array> = tables();
      new DataView(entries.hhea!.buffer).setUint16(34, metrics);
      // The box of glyph 1 starts at 3.
      new DataView(entries.glyf!.buffer).setInt16(2, 3);
      entries.hmtx = table(hmtx.length * 2, (view: DataView): void =>
        hmtx.forEach((word: number, index: number): void => view.setInt16(index * 2, word)));
      const { glyphs, findings }: IAutoMovieFont = decodeTrueTypeFont(sfnt(entries));
      return [glyphs[0]!.contours[0]![0]!.start[0], (findings ?? []).map(({ path }): string => path)];
    };
    assert.deepEqual(left(2, [500, 0, 500, 40]), [37, []]);
    assert.deepEqual(left(1, [500, 0, -20]), [-23, []]);
    assert.deepEqual(left(1, [500, 0]), [0, ["hmtx"]]);
  });

  test("reads the glyphs and the kerning of the wanted characters alone", (): void => {
    const whole: IAutoMovieFont = decodeTrueTypeFont(sfnt(tables()));
    assert.deepEqual(decodeTrueTypeFont(sfnt(tables()), { characters: "Bé" }), {
      ...whole,
      glyphs: [whole.glyphs[1]],
      kerning: [{ left: 0x42, right: 0x42, value: -50 }],
    });
  });

  test("admits the Apple 'true' tag and reads a font without kerning or OS/2 as having none", (): void => {
    const { kern: _kern, "OS/2": _os2, ...rest }: ReturnType<typeof tables> = tables();
    const font: IAutoMovieFont = decodeTrueTypeFont(sfnt(rest, 0x74727565));
    assert.deepEqual(font.kerning, []);
    assert.equal(font.fsType, null);
  });

  test("reads a glyph nested deeper than maxp declares and reports it, with every name of the font", (): void => {
    const entries: Record<string, Uint8Array> = tables();
    // Glyph 0 is the triangle, and glyph 1 places it by ARGS_ARE_XY_VALUES without an offset.
    entries.glyf = table(48, (view: DataView, bytes: Uint8Array): void => {
      bytes.set(tables().glyf!);
      view.setInt16(30, -1);
      view.setUint16(40, 0x0002);
    });
    entries.loca = table(6, (view: DataView): void => {
      view.setUint16(2, 15);
      view.setUint16(4, 24);
    });
    entries.maxp = table(32, (view: DataView): void => {
      view.setUint32(0, 0x00010000);
      view.setUint16(4, 2);
      view.setUint16(10, 3);
    });
    // One Windows Unicode record of name 16 in Korean.
    entries.name = table(20, (view: DataView): void => {
      [0, 1, 18, 3, 1, 0x0412, 16, 2, 0, 0xac00].forEach((word: number, index: number): void => view.setUint16(index * 2, word));
    });
    const font: IAutoMovieFont = decodeTrueTypeFont(sfnt(entries));
    assert.deepEqual(font.glyphs, decodeTrueTypeFont(sfnt(tables())).glyphs);
    assert.deepEqual(font.findings!.map(({ path }): string => path), ["glyf[1]"]);
    assert.deepEqual(font.names.all, [{ id: 16, language: "ko-KR", text: "가" }]);
    new DataView(entries.maxp.buffer).setUint16(30, 1);
    assert.equal(decodeTrueTypeFont(sfnt(entries)).findings, undefined);
    // The three points of the composite pass a limit of two and are read all the same.
    new DataView(entries.maxp.buffer).setUint16(10, 2);
    const crowded: IAutoMovieFont = decodeTrueTypeFont(sfnt(entries));
    assert.deepEqual(crowded.glyphs, font.glyphs);
    assert.deepEqual(crowded.findings!.map(({ path }): string => path), ["glyf[1]"]);
  });

  test("reads the first font of a collection and tells it", (): void => {
    const own: Uint8Array = sfnt(tables(), 0x00010000, 16);
    const bytes: Uint8Array = new Uint8Array(16 + own.length);
    const view: DataView = new DataView(bytes.buffer);
    bytes.set(new TextEncoder().encode("ttcf"));
    view.setUint16(4, 1);
    view.setUint32(8, 1);
    view.setUint32(12, 16);
    bytes.set(own, 16);
    const { findings, ...font }: IAutoMovieFont = decodeTrueTypeFont(bytes);
    assert.deepEqual(font, decodeTrueTypeFont(sfnt(tables())));
    assert.deepEqual(findings!.map(({ path }): string => path), ["ttcf"]);
  });

  test("names each unsupported container by its tag", (): void => {
    for (const [tag, message] of [
      ["OTTO", "The font has CFF outlines (sfnt version OTTO); only TrueType outlines are supported"],

      ["wOFF", "The bytes are a WOFF font; supply the uncompressed TrueType font"],
      ["wOF2", "The bytes are a WOFF2 font; supply the uncompressed TrueType font"],
    ] as const) {
      const bytes: Uint8Array = new Uint8Array(12);
      bytes.set(new TextEncoder().encode(tag));
      assert.throws((): ReturnType<typeof decodeTrueTypeFont> => decodeTrueTypeFont(bytes), { message });
    }
    assert.throws((): ReturnType<typeof decodeTrueTypeFont> => decodeTrueTypeFont(sfnt(tables(), 0x00020000)), {
      message: "The bytes are not a TrueType font: sfnt version 0x00020000",
    });
  });

  test("refuses a font without a required table, a unit or an advance", (): void => {
    const { head: _head, ...headless }: ReturnType<typeof tables> = tables();
    assert.throws((): ReturnType<typeof decodeTrueTypeFont> => decodeTrueTypeFont(sfnt(headless)), {
      message: 'The TrueType font is missing required table "head"',
    });
    const cases: readonly (readonly [string, (view: DataView) => void, string])[] = [
      ["head", (view: DataView): void => view.setUint16(18, 0), "The TrueType font states 0 units per em, so its outlines have no size"],
      ["hhea", (view: DataView): void => view.setUint16(34, 0), "The TrueType font has no horizontal metric, so no glyph has an advance"],
    ];
    for (const [name, change, message] of cases) {
      const entries: Record<string, Uint8Array> = tables();
      change(new DataView(entries[name]!.buffer));
      assert.throws((): ReturnType<typeof decodeTrueTypeFont> => decodeTrueTypeFont(sfnt(entries)), { message });
    }
    const short: Record<string, Uint8Array> = { ...tables(), maxp: new Uint8Array(4) };
    assert.throws((): ReturnType<typeof decodeTrueTypeFont> => decodeTrueTypeFont(sfnt(short)), {
      message: "maxp: The table is 4 bytes and needs at least 6.",
    });
  });

  test("tells a field that breaks the format and decodes the font as it stands", (): void => {
    const whole: IAutoMovieFont = decodeTrueTypeFont(sfnt(tables()));
    const empty: IAutoMovieFont["glyphs"] = whole.glyphs.map(
      (glyph: IAutoMovieFont["glyphs"][number]): IAutoMovieFont["glyphs"][number] => ({ ...glyph, contours: [] }),
    );
    const cases: readonly (readonly [string, (view: DataView) => void, Partial<IAutoMovieFont>, string[]])[] = [
      ["head", (view: DataView): void => view.setUint32(12, 0), {}, ["head"]],
      ["head", (view: DataView): void => view.setUint16(18, 15), { unitsPerEm: 15 }, ["head"]],
      // Three metrics for two glyphs, of which the table holds one.
      ["hhea", (view: DataView): void => view.setUint16(34, 3), {}, ["hhea", "hmtx"]],
      // Glyph 1 from byte 20 to byte 10.
      [
        "loca",
        (view: DataView): void => {
          view.setUint16(2, 10);
          view.setUint16(4, 5);
        },
        { glyphs: empty },
        ["glyf[1]"],
      ],
      // Glyph 1 ends at byte 32 of the 30, and its outline at byte 29.
      ["loca", (view: DataView): void => view.setUint16(4, 16), {}, ["glyf[1]"]],
      // Its only contour ends at a point past its data.
      ["glyf", (view: DataView): void => view.setUint16(10, 900), { glyphs: empty }, ["glyf[1]"]],
    ];
    for (const [name, change, expected, paths] of cases) {
      const entries: Record<string, Uint8Array> = tables();
      change(new DataView(entries[name]!.buffer));
      const { findings, ...font }: IAutoMovieFont = decodeTrueTypeFont(sfnt(entries));
      assert.deepEqual(font, { ...whole, ...expected });
      assert.deepEqual(findings!.map(({ path }): string => path), paths);
    }
  });

  test("reads an optional table that is cut off as an absent one", (): void => {
    const whole: IAutoMovieFont = decodeTrueTypeFont(sfnt(tables()));
    for (const [name, length, expected] of [
      // The pairs of the kern table stand in for those of GPOS.
      ["GPOS", 9, {}],
      ["kern", 3, { kerning: [] }],
      ["name", 5, {}],
      ["OS/2", 9, { fsType: null }],
    ] as const) {
      const { findings, ...font }: IAutoMovieFont = decodeTrueTypeFont(sfnt({ ...tables(), [name]: new Uint8Array(length) }));
      assert.deepEqual(font, { ...whole, ...expected });
      assert.deepEqual(findings!.map(({ path }): string => path), [name]);
    }
  });

  test("reads the bytes that a table past the end of the file still has", (): void => {
    const bytes: Uint8Array = sfnt(tables());
    // The first record's length now runs past the end.
    new DataView(bytes.buffer).setUint32(24, bytes.length);
    const { findings, ...font }: IAutoMovieFont = decodeTrueTypeFont(bytes);
    assert.deepEqual(font, decodeTrueTypeFont(sfnt(tables())));
    assert.deepEqual(findings!.map(({ path }): string => path), ["head"]);
  });
});

interface IFontTable {
  name: string;
  offset: number;
  bytes: Uint8Array;
}
