import type { IAutoMovieFont } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestFont } from "./AutoMovieIngestFont";

interface IFontTableRecord {
  readonly name: string;
  readonly offset: number;
  readonly bytes: Uint8Array;
}

type NameRecordSpec = readonly [
  platform: number,
  encoding: number,
  language: number,
  id: number,
  text: readonly number[],
];

/** Write big-endian table bytes via a DataView callback. */
function makeTable(
  length: number,
  fill: (view: DataView, bytes: Uint8Array) => void,
): Uint8Array {
  const bytes: Uint8Array = new Uint8Array(length);
  fill(new DataView(bytes.buffer), bytes);
  return bytes;
}

/** Assemble a single sfnt binary with optional base offset (for TTC collections). */
function buildSfnt(
  entries: Record<string, Uint8Array>,
  version: number = 0x00010000,
  base: number = 0,
): { readonly bytes: Uint8Array; readonly offsets: Record<string, number> } {
  const names: string[] = Object.keys(entries);
  let offset: number = 12 + names.length * 16;
  const records: IFontTableRecord[] = names.map((name: string): IFontTableRecord => {
    const record: IFontTableRecord = { name, offset, bytes: entries[name]! };
    offset += Math.ceil(record.bytes.length / 4) * 4;
    return record;
  });
  const bytes: Uint8Array = new Uint8Array(offset);
  const view: DataView = new DataView(bytes.buffer);
  const offsets: Record<string, number> = {};
  view.setUint32(0, version);
  view.setUint16(4, names.length);
  records.forEach((record: IFontTableRecord, index: number): void => {
    const at: number = 12 + index * 16;
    for (let c: number = 0; c < 4; ++c)
      bytes[at + c] = record.name.charCodeAt(c);
    view.setUint32(at + 8, base + record.offset);
    view.setUint32(at + 12, record.bytes.length);
    bytes.set(record.bytes, record.offset);
    offsets[record.name] = base + record.offset;
  });
  return { bytes, offsets };
}

/** Encode a format 0 `name` table. */
function makeNameTable(records: readonly NameRecordSpec[]): Uint8Array {
  const textOffset: number = 6 + records.length * 12;
  const textLen: number = records.reduce(
    (sum: number, rec: NameRecordSpec): number => sum + rec[4].length,
    0,
  );
  const bytes: Uint8Array = new Uint8Array(textOffset + textLen);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(2, records.length);
  view.setUint16(4, textOffset);
  let rel: number = 0;
  records.forEach(
    ([platform, encoding, language, id, text]: NameRecordSpec, idx: number): void => {
      const at: number = 6 + idx * 12;
      view.setUint16(at, platform);
      view.setUint16(at + 2, encoding);
      view.setUint16(at + 4, language);
      view.setUint16(at + 6, id);
      view.setUint16(at + 8, text.length);
      view.setUint16(at + 10, rel);
      bytes.set(text, textOffset + rel);
      rel += text.length;
    },
  );
  return bytes;
}

/** Encode ASCII string to UTF-16BE bytes. */
function utf16be(text: string): number[] {
  const out: number[] = [];
  for (let i: number = 0; i < text.length; ++i) {
    const code: number = text.charCodeAt(i);
    out.push((code >> 8) & 0xff, code & 0xff);
  }
  return out;
}

/** Encode a GPOS table with scripts referencing shared/distinct pair-adjustment lookups. */
function buildGposTable(
  scripts: readonly { readonly tag: string; readonly lookups: readonly number[] }[],
  subtables: readonly (readonly number[])[],
): { readonly bytes: Uint8Array; readonly lookupOffsets: readonly number[] } {
  const words: number[] = [1, 0, 0, 0, 0];
  const tagWords = (tag: string): number[] => [
    tag.charCodeAt(0) * 256 + tag.charCodeAt(1),
    tag.charCodeAt(2) * 256 + tag.charCodeAt(3),
  ];
  const at = (): number => words.length * 2;

  words[2] = at();
  words.push(scripts.length);
  scripts.forEach(({ tag }, index: number): void => {
    words.push(...tagWords(tag), 2 + scripts.length * 6 + index * 12);
  });
  scripts.forEach((_, index: number): void => {
    words.push(4, 0, 0, 0xffff, 1, index);
  });

  words[3] = at();
  const featureStart: number = 2 + scripts.length * 6;
  words.push(scripts.length);
  let featureOffset: number = featureStart;
  for (const { lookups } of scripts) {
    words.push(...tagWords("kern"), featureOffset);
    featureOffset += 4 + lookups.length * 2;
  }
  for (const { lookups } of scripts) {
    words.push(0, lookups.length, ...lookups);
  }

  const lookupListBase: number = at();
  words[4] = lookupListBase;
  words.push(subtables.length);
  let lookupRel: number = 2 + subtables.length * 2;
  const lookupOffsets: number[] = [];
  for (const body of subtables) {
    words.push(lookupRel);
    lookupOffsets.push(lookupListBase + lookupRel);
    lookupRel += 8 + body.length * 2;
  }
  for (const body of subtables) {
    words.push(2, 0, 1, 8, ...body);
  }

  const bytes: Uint8Array = new Uint8Array(words.length * 2);
  const view: DataView = new DataView(bytes.buffer);
  words.forEach((w: number, i: number): void => view.setUint16(i * 2, w & 0xffff));
  return { bytes, lookupOffsets };
}

/**
 * Font A (unrelated geometric font): 4 glyphs (0 empty, 1 triangle, 2 square, 3 diamond),
 * cmap format 4 mapping U+0041->1, U+0042->2, U+0043->3, GPOS format 2 class kerning,
 * multilingual name v0 table, OS/2 fsType=8.
 */
function buildFontATables(
  gposOverride?: Uint8Array,
): Record<string, Uint8Array> {
  // Glyph 1: right triangle (0,0)-(6,0)-(0,4).
  const g1: Uint8Array = makeTable(30, (v: DataView, b: Uint8Array): void => {
    v.setInt16(0, 1);
    v.setUint16(10, 2);
    b.set([1, 1, 1], 14);
    v.setInt16(19, 6);
    v.setInt16(21, -6);
    v.setInt16(27, 4);
  });
  // Glyph 2: unit triangle (0,0)-(2,0)-(0,2).
  const g2: Uint8Array = makeTable(30, (v: DataView, b: Uint8Array): void => {
    v.setInt16(0, 1);
    v.setUint16(10, 2);
    b.set([1, 1, 1], 14);
    v.setInt16(19, 2);
    v.setInt16(21, -2);
    v.setInt16(27, 2);
  });
  // Glyph 3: tall triangle (0,0)-(3,0)-(0,8).
  const g3: Uint8Array = makeTable(30, (v: DataView, b: Uint8Array): void => {
    v.setInt16(0, 1);
    v.setUint16(10, 2);
    b.set([1, 1, 1], 14);
    v.setInt16(19, 3);
    v.setInt16(21, -3);
    v.setInt16(27, 8);
  });
  const glyf: Uint8Array = new Uint8Array(90);
  glyf.set(g1, 0);
  glyf.set(g2, 30);
  glyf.set(g3, 60);

  // Format 4 cmap: segment [0x41..0x43] delta = 1 - 0x41 = -64, sentinel 0xFFFF.
  const cmap: Uint8Array = makeTable(44, (v: DataView): void => {
    v.setUint16(2, 1); // 1 encoding record
    v.setUint16(4, 3); // Windows
    v.setUint16(6, 1); // Unicode BMP
    v.setUint32(8, 12); // subtable offset
    v.setUint16(12, 4); // format 4
    v.setUint16(14, 32); // length
    v.setUint16(18, 4); // segCountX2 = 2 * 2
    v.setUint16(26, 0x43); // endCode[0]
    v.setUint16(28, 0xffff); // endCode[1]
    v.setUint16(32, 0x41); // startCode[0]
    v.setUint16(34, 0xffff); // startCode[1]
    v.setInt16(36, 1 - 0x41); // idDelta[0]
    v.setInt16(38, 1); // idDelta[1]
    v.setUint16(40, 0); // idRangeOffset[0]
    v.setUint16(42, 0); // idRangeOffset[1]
  });

  // GPOS format 2 class kerning: lefts 1,2 covered; left class1={2}, right class1={2,3}.
  const classSubtable: readonly number[] = [
    2, 24, 0x0004, 0, 32, 40, 2, 2,
    0, -30, -10, -45,
    1, 2, 1, 2, // coverage format 1: [1, 2]
    1, 2, 1, 1, // classDef1 format 1: glyph 2 -> class 1
    2, 1, 2, 3, 1, // classDef2 format 2: [2..3] -> class 1
  ];
  const gpos: Uint8Array =
    gposOverride ??
    buildGposTable([{ tag: "DFLT", lookups: [0] }], [classSubtable]).bytes;

  return {
    head: makeTable(54, (v: DataView): void => {
      v.setUint32(12, 0x5f0f3cf5);
      v.setUint16(18, 2048);
    }),
    hhea: makeTable(36, (v: DataView): void => {
      v.setInt16(4, 1600);
      v.setInt16(6, -400);
      v.setInt16(8, 120);
      v.setUint16(34, 4);
    }),
    maxp: makeTable(6, (v: DataView): void => v.setUint16(4, 4)),
    hmtx: makeTable(16, (v: DataView): void => {
      v.setUint16(0, 600);
      v.setUint16(4, 700);
      v.setUint16(8, 650);
      v.setUint16(12, 720);
    }),
    loca: makeTable(10, (v: DataView): void => {
      v.setUint16(0, 0);
      v.setUint16(2, 0);
      v.setUint16(4, 15);
      v.setUint16(6, 30);
      v.setUint16(8, 45);
    }),
    glyf,
    cmap,
    GPOS: gpos,
    name: makeNameTable([
      [0, 0, 0, 1, utf16be("AlphaGeo")],
      [3, 1, 0x040c, 1, utf16be("AlphaGeo FR")],
      [3, 1, 0x0409, 1, utf16be("AlphaGeo US")],
      [3, 1, 0x0412, 1, [0xac, 0x00, 0xb0, 0x98]], // 가나
      [3, 1, 0x0409, 13, utf16be("Open Font License")],
      [3, 1, 0x0409, 14, utf16be("https://example.invalid/ofl")],
      [3, 1, 0x0412, 16, [0xae, 0x00, 0xaf, 0x34]], // 글꼴
    ]),
    "OS/2": makeTable(10, (v: DataView): void => v.setUint16(8, 8)),
  };
}

/**
 * Font B (unrelated composite font): format 12 cmap mapping U+0058 ('X') and U+0059 ('Y')
 * to composite glyph 1 (which places glyph 0 at x=+5, y=+2), kern format 0, name v1 table.
 */
function buildFontBTables(): Record<string, Uint8Array> {
  // Glyph 0: simple triangle (0,0)-(4,0)-(0,3). Glyph 1: composite of glyph 0 with offset (5, 2).
  const glyf: Uint8Array = makeTable(48, (v: DataView, b: Uint8Array): void => {
    v.setInt16(0, 1);
    v.setUint16(10, 2);
    b.set([1, 1, 1], 14);
    v.setInt16(19, 4);
    v.setInt16(21, -4);
    v.setInt16(27, 3);
    // Composite glyph 1 at byte 30: flags = ARGS_ARE_XY_VALUES (0x0002), glyphIndex=0, dx=5, dy=2.
    v.setInt16(30, -1);
    v.setUint16(40, 0x0002);
    v.setUint16(42, 0);
    b[44] = 5;
    b[45] = 2;
  });
  const cmap: Uint8Array = makeTable(52, (v: DataView): void => {
    v.setUint16(2, 1);
    v.setUint16(4, 3);
    v.setUint16(6, 10);
    v.setUint32(8, 12);
    v.setUint16(12, 12);
    v.setUint32(16, 40);
    v.setUint32(24, 2);
    v.setUint32(28, 0x58);
    v.setUint32(32, 0x58);
    v.setUint32(36, 1);
    v.setUint32(40, 0x59);
    v.setUint32(44, 0x59);
    v.setUint32(48, 1);
  });
  // Name v1 table with 1 record using custom langTag 0x8000 = "ko" -> "글".
  const nameV1: Uint8Array = Uint8Array.of(
    0, 1, 0, 1, 0, 24,
    0, 0, 0, 4, 0x80, 0, 0, 1, 0, 2, 0, 0,
    0, 1, 0, 4, 0, 2,
    0xae, 0, 0, 0x6b, 0, 0x6f,
  );
  return {
    head: makeTable(54, (v: DataView): void => {
      v.setUint32(12, 0x5f0f3cf5);
      v.setUint16(18, 1000);
    }),
    hhea: makeTable(36, (v: DataView): void => {
      v.setInt16(4, 850);
      v.setInt16(6, -150);
      v.setInt16(8, 50);
      v.setUint16(34, 1);
    }),
    maxp: makeTable(32, (v: DataView): void => {
      v.setUint32(0, 0x00010000);
      v.setUint16(4, 2);
      v.setUint16(10, 3);
      v.setUint16(30, 1);
    }),
    hmtx: makeTable(6, (v: DataView): void => v.setUint16(0, 520)),
    loca: makeTable(6, (v: DataView): void => {
      v.setUint16(2, 15);
      v.setUint16(4, 24);
    }),
    glyf,
    cmap,
    kern: makeTable(24, (v: DataView): void => {
      v.setUint16(2, 1);
      v.setUint16(6, 20);
      v.setUint16(8, 1);
      v.setUint16(10, 1);
      v.setUint16(18, 1);
      v.setUint16(20, 1);
      v.setInt16(22, -35);
    }),
    name: nameV1,
  };
}

describe("AutoMovieIngestFont", (): void => {
  test("decodes unrelated fonts and resolves names via public decode, chooseName and names", (): void => {
    const fontABytes: Uint8Array = buildSfnt(buildFontATables()).bytes;
    const fontA: IAutoMovieFont = AutoMovieIngestFont.decode(fontABytes, {
      languages: ["en", "fr"],
    });
    assert.equal(fontA.unitsPerEm, 2048);
    assert.equal(fontA.ascender, 1600);
    assert.equal(fontA.descender, -400);
    assert.equal(fontA.lineGap, 120);
    assert.equal(fontA.fsType, 8);
    assert.equal(fontA.findings, undefined);
    assert.deepEqual(
      fontA.glyphs.map(({ codePoint, advance }) => [codePoint, advance]),
      [
        [0x41, 700],
        [0x42, 650],
        [0x43, 720],
      ],
    );
    assert.deepEqual(fontA.glyphs[0]!.contours, [
      [
        { start: [0, 0], control: [3, 0], end: [6, 0] },
        { start: [6, 0], control: [3, 2], end: [0, 4] },
        { start: [0, 4], control: [0, 2], end: [0, 0] },
      ],
    ]);
    assert.deepEqual(fontA.kerning, [
      { left: 0x41, right: 0x42, value: -30 },
      { left: 0x41, right: 0x43, value: -30 },
      { left: 0x42, right: 0x41, value: -10 },
      { left: 0x42, right: 0x42, value: -45 },
      { left: 0x42, right: 0x43, value: -45 },
    ]);
    assert.equal(fontA.names.family, "AlphaGeo US");
    assert.equal(fontA.names.licenseDescription, "Open Font License");
    assert.equal(fontA.names.licenseUrl, "https://example.invalid/ofl");

    // Public chooseName: RFC 4647 exact, region prefix, case-insensitivity, priority, fallback, null.
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 1), "AlphaGeo");
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 1, ["ko"]), "가나");
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 1, ["ja", "FR"]), "AlphaGeo FR");
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 1, ["en-US"]), "AlphaGeo US");
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 1, ["de"]), "AlphaGeo");
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 16, ["ko"]), "글꼴");
    assert.equal(AutoMovieIngestFont.chooseName(fontA, 99, ["en"]), null);
    assert.equal(
      AutoMovieIngestFont.chooseName({ names: { family: null, licenseDescription: null, licenseUrl: null } }, 1, ["en"]),
      null,
    );

    // Public names lists all records in file order matching decoded names.all.
    const listedA: AutoMovieIngestFont.IName[] = AutoMovieIngestFont.names(fontABytes);
    assert.deepEqual(listedA, fontA.names.all);

    // Unrelated Font B: composite glyph with offset + format 12 cmap + kern + v1 name tag in TTC collection.
    const fontBOwn: Uint8Array = buildSfnt(buildFontBTables(), 0x00010000, 16).bytes;
    const ttc: Uint8Array = new Uint8Array(16 + fontBOwn.length);
    const ttcView: DataView = new DataView(ttc.buffer);
    ttc.set(new TextEncoder().encode("ttcf"));
    ttcView.setUint16(4, 1);
    ttcView.setUint32(8, 1);
    ttcView.setUint32(12, 16);
    ttc.set(fontBOwn, 16);

    const fontB: IAutoMovieFont = AutoMovieIngestFont.decode(ttc, {
      languages: ["ko"],
    });
    assert.equal(fontB.unitsPerEm, 1000);
    assert.equal(fontB.fsType, null);
    assert.equal(fontB.names.family, "글");
    assert.equal(AutoMovieIngestFont.chooseName(fontB, 1, ["ko"]), "글");
    // Composite glyph 1 shifts glyph 0 by (+5, +2), while origin shift is 0.
    assert.deepEqual(fontB.glyphs[0]!.contours[0]![0]!.start, [5, 2]);
    assert.equal(fontB.kerning.length, 4);
    assert.deepEqual(
      (fontB.findings ?? []).map(({ path }): string => path),
      ["ttcf"],
    );

    const ttcNameFindings: AutoMovieIngestFont.IFinding[] = [];
    const listedB: AutoMovieIngestFont.IName[] = AutoMovieIngestFont.names(
      ttc,
      ttcNameFindings,
    );
    assert.deepEqual(listedB, [{ id: 1, language: "ko", text: "글" }]);
    assert.deepEqual(
      ttcNameFindings.map(({ path }): string => path),
      ["ttcf"],
    );

    // Subset decoding via options.characters filters both glyphs and kerning.
    const subset: IAutoMovieFont = AutoMovieIngestFont.decode(fontABytes, {
      characters: "AC",
    });
    assert.deepEqual(
      subset.glyphs.map(({ codePoint }): number => codePoint),
      [0x41, 0x43],
    );
    assert.deepEqual(subset.kerning, [{ left: 0x41, right: 0x43, value: -30 }]);
  });

  test("refuses unsupported containers, missing required tables, invalid metrics and invalid kerning budgets", (): void => {
    for (const [tag, pattern] of [
      ["OTTO", /CFF outlines/u],
      ["wOFF", /WOFF font/u],
      ["wOF2", /WOFF2 font/u],
    ] as const) {
      const bytes: Uint8Array = new Uint8Array(12);
      bytes.set(new TextEncoder().encode(tag));
      assert.throws(() => AutoMovieIngestFont.decode(bytes), pattern);
      assert.throws(() => AutoMovieIngestFont.names(bytes), pattern);
    }

    const validTables: Record<string, Uint8Array> = buildFontATables();
    const { head: _head, ...missingHead } = validTables;
    assert.throws(
      () => AutoMovieIngestFont.decode(buildSfnt(missingHead).bytes),
      /missing required table "head"/u,
    );

    const zeroEm: Record<string, Uint8Array> = buildFontATables();
    new DataView(zeroEm.head!.buffer).setUint16(18, 0);
    assert.throws(
      () => AutoMovieIngestFont.decode(buildSfnt(zeroEm).bytes),
      /0 units per em/u,
    );

    const noMetrics: Record<string, Uint8Array> = buildFontATables();
    new DataView(noMetrics.hhea!.buffer).setUint16(34, 0);
    assert.throws(
      () => AutoMovieIngestFont.decode(buildSfnt(noMetrics).bytes),
      /no horizontal metric/u,
    );

    const validBytes: Uint8Array = buildSfnt(validTables).bytes;
    for (const badLimit of [0, -5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.throws(
        () =>
          AutoMovieIngestFont.decode(validBytes, {
            maxKerningPairs: badLimit,
          }),
        /maxKerningPairs must be a positive safe integer/u,
      );
    }
  });

  test("preserves usable font data with findings on damaged tables, broken glyphs and kerning budget overflow", (): void => {
    // Damaged head magic + broken glyph 1 contour + truncated optional OS/2 table.
    const damaged: Record<string, Uint8Array> = buildFontATables();
    new DataView(damaged.head!.buffer).setUint32(12, 0x12345678);
    new DataView(damaged.glyf!.buffer).setUint16(10, 999);
    damaged["OS/2"] = new Uint8Array(4);
    const decoded: IAutoMovieFont = AutoMovieIngestFont.decode(
      buildSfnt(damaged).bytes,
    );
    assert.equal(decoded.glyphs.length, 3);
    // Glyph 1 is empty but keeps its advance; glyph 2 and 3 keep intact outlines.
    assert.deepEqual(decoded.glyphs[0]!.contours, []);
    assert.equal(decoded.glyphs[0]!.advance, 700);
    assert.equal(decoded.glyphs[1]!.contours.length, 1);
    assert.equal(decoded.glyphs[2]!.contours.length, 1);
    assert.equal(decoded.fsType, null);
    assert.deepEqual(
      (decoded.findings ?? []).map(({ path }): string => path),
      ["head", "glyf[1]", "OS/2"],
    );

    // Truncated name record in AutoMovieIngestFont.names preserves earlier valid records + finding.
    const truncNameTables: Record<string, Uint8Array> = buildFontATables();
    truncNameTables.name = makeNameTable([
      [3, 1, 0x0409, 1, utf16be("Kept")],
      [3, 1, 0x0409, 2, utf16be("Cut")],
    ]).subarray(0, -1);
    const nameFindings: AutoMovieIngestFont.IFinding[] = [];
    const survivingNames: AutoMovieIngestFont.IName[] = AutoMovieIngestFont.names(
      buildSfnt(truncNameTables).bytes,
      nameFindings,
    );
    assert.deepEqual(survivingNames, [
      { id: 1, language: "en-US", text: "Kept" },
    ]);
    assert.deepEqual(
      nameFindings.map(({ path }): string => path),
      ["name"],
    );

    // Kerning budget caps GPOS class-kerning expansion and reports GPOS finding while preserving pairs.
    const cappedGpos: IAutoMovieFont = AutoMovieIngestFont.decode(
      buildSfnt(buildFontATables()).bytes,
      { maxKerningPairs: 3 },
    );
    assert.equal(cappedGpos.kerning.length, 3);
    assert.deepEqual(
      (cappedGpos.findings ?? []).map(({ path }): string => path),
      ["GPOS"],
    );
    assert.match(cappedGpos.findings![0]!.reason, /exceeded the limit of 3/u);

    // Kerning budget also caps multi-code-point glyph expansion from `kern` table.
    const cappedKern: IAutoMovieFont = AutoMovieIngestFont.decode(
      buildSfnt(buildFontBTables()).bytes,
      { maxKerningPairs: 2 },
    );
    assert.equal(cappedKern.kerning.length, 2);
    assert.deepEqual(
      (cappedKern.findings ?? []).map(({ path }): string => path),
      ["kern"],
    );
  });

  test("bounds GPOS work by caching shared lookups across scripts and filtering wanted glyphs", (): void => {
    // MX5: 4 vs 8 scripts sharing lookup 0 (each paired with a distinct extra lookup so script
    // lookup lists differ) must parse lookup 0 once, unlike an unshared-lookup control.
    const pairSubtable = (left: number, right: number, val: number): number[] => [
      1, 20, 0x0004, 0, 1, 12,
      1, right, val & 0xffff,
      1, 1, left,
    ];
    const measureShared = (scriptCount: number, shareZero: boolean): {
      readonly reads: number;
      readonly kerning: readonly IAutoMovieFont["kerning"][number][];
    } => {
      const subtables: number[][] = [];
      const scripts: { readonly tag: string; readonly lookups: readonly number[] }[] = [];
      if (shareZero) {
        subtables.push(pairSubtable(1, 2, -25));
        for (let s: number = 0; s < scriptCount; ++s) {
          subtables.push(pairSubtable(2, 3, -10 - s));
          scripts.push({
            tag: s === 0 ? "DFLT" : `sc0${s}`,
            lookups: [0, s + 1],
          });
        }
      } else {
        for (let s: number = 0; s < scriptCount; ++s) {
          subtables.push(pairSubtable(1, 2, -25));
          subtables.push(pairSubtable(2, 3, -10 - s));
          scripts.push({
            tag: s === 0 ? "DFLT" : `sc0${s}`,
            lookups: [s * 2, s * 2 + 1],
          });
        }
      }
      const builtGpos = buildGposTable(scripts, subtables);
      const tables: Record<string, Uint8Array> = buildFontATables(builtGpos.bytes);
      const sfntBuilt = buildSfnt(tables);
      const gposBase: number = sfntBuilt.offsets.GPOS!;
      // Track bytes read inside lookup 0 (for shared) or across all first lookups (for unshared control).
      const lookup0Start: number = gposBase + builtGpos.lookupOffsets[0]!;
      const lookup0End: number = gposBase + builtGpos.lookupOffsets[1]!;
      let lookupReads: number = 0;
      const originalGetUint16 = DataView.prototype.getUint16;
      const originalGetInt16 = DataView.prototype.getInt16;
      const trackedRanges: readonly [number, number][] = shareZero
        ? [[lookup0Start, lookup0End]]
        : Array.from({ length: scriptCount }, (_, s: number): [number, number] => [
            gposBase + builtGpos.lookupOffsets[s * 2]!,
            gposBase + builtGpos.lookupOffsets[s * 2 + 1]!,
          ]);
      const inRange = (abs: number): boolean =>
        trackedRanges.some(([lo, hi]) => abs >= lo && abs < hi);
      DataView.prototype.getUint16 = function (offset: number, little?: boolean): number {
        if (this.buffer === sfntBuilt.bytes.buffer && inRange(this.byteOffset + offset))
          ++lookupReads;
        return originalGetUint16.call(this, offset, little);
      };
      DataView.prototype.getInt16 = function (offset: number, little?: boolean): number {
        if (this.buffer === sfntBuilt.bytes.buffer && inRange(this.byteOffset + offset))
          ++lookupReads;
        return originalGetInt16.call(this, offset, little);
      };
      try {
        const font: IAutoMovieFont = AutoMovieIngestFont.decode(sfntBuilt.bytes);
        return { reads: lookupReads, kerning: font.kerning };
      } finally {
        DataView.prototype.getUint16 = originalGetUint16;
        DataView.prototype.getInt16 = originalGetInt16;
      }
    };

    const shared4 = measureShared(4, true);
    const shared8 = measureShared(8, true);
    const unshared8 = measureShared(8, false);
    assert.deepEqual(shared8.kerning, unshared8.kerning);
    assert.equal(shared4.reads, shared8.reads);
    assert.ok(shared8.reads > 0 && unshared8.reads >= shared8.reads * 8);

    // MX6: Format 1 class definition spanning 256 vs 512 glyphs reads O(|wanted|) when
    // decoding options.characters: "AB", whereas format 2 overlapping ranges keep last winner.
    const measureClassReads = (classGlyphCount: number): number => {
      // Coverage format 2: single range [1..classGlyphCount] start 0; plus overlapping range [1..2] -> class 1.
      const covOffset: number = 24;
      const class1Offset: number = 36;
      const class2Offset: number = class1Offset + 6 + classGlyphCount * 2;
      const subtable: number[] = [
        2, covOffset, 0x0004, 0, class1Offset, class2Offset, 2, 2,
        0, -20, 0, -55,
        // Coverage format 2 at byte 24 (6 words = 12 bytes): [1..classGlyphCount] start=0
        2, 1, 1, classGlyphCount, 0, 0,
        // ClassDef1 format 1 at byte 36: first=1, count=classGlyphCount, glyph 1->class 1, rest 0
        1, 1, classGlyphCount, 1, ...new Array<number>(classGlyphCount - 1).fill(0),
        // ClassDef2 format 2 with overlapping ranges: [1..classGlyphCount]->0 then [2..2]->1 (last wins)
        2, 2, 1, classGlyphCount, 0, 2, 2, 1,
      ];
      const builtGpos = buildGposTable([{ tag: "DFLT", lookups: [0] }], [subtable]);
      const sfntBuilt = buildSfnt(buildFontATables(builtGpos.bytes));
      const class1AbsStart: number =
        sfntBuilt.offsets.GPOS! + builtGpos.lookupOffsets[0]! + 8 + class1Offset + 6;
      const class1AbsEnd: number = class1AbsStart + classGlyphCount * 2;
      let reads: number = 0;
      const originalGetUint16 = DataView.prototype.getUint16;
      DataView.prototype.getUint16 = function (offset: number, little?: boolean): number {
        const abs: number = this.byteOffset + offset;
        if (
          this.buffer === sfntBuilt.bytes.buffer &&
          abs >= class1AbsStart &&
          abs < class1AbsEnd
        )
          ++reads;
        return originalGetUint16.call(this, offset, little);
      };
      try {
        const font: IAutoMovieFont = AutoMovieIngestFont.decode(sfntBuilt.bytes, {
          characters: "AB",
        });
        // Glyph 1 (class 1) -> glyph 2 (class 1 from later overlapping range) = -55,
        // and glyph 2 (class 0) -> glyph 2 (class 1) = -20.
        assert.deepEqual(font.kerning, [
          { left: 0x41, right: 0x42, value: -55 },
          { left: 0x42, right: 0x42, value: -20 },
        ]);
        return reads;
      } finally {
        DataView.prototype.getUint16 = originalGetUint16;
      }
    };

    const classReads256: number = measureClassReads(256);
    const classReads512: number = measureClassReads(512);
    assert.equal(classReads256, 2);
    assert.equal(classReads512, 2);
  });
});
