import type { IAutoMovieFont, IAutoMovieFontGlyph } from "@automovie/interface";
import { nclose, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { makeRng } from "../test/engine/makeRng";
import { buildTextGeometry } from "./buildTextGeometry";
import { layoutText } from "./layoutText";

function makeSquareGlyph(codePoint: number, advance: number, onAdvanceRead?: () => void): IAutoMovieFontGlyph {
  const w: number = advance * 0.8;
  const h: number = 700;
  const glyph: IAutoMovieFontGlyph = {
    codePoint,
    get advance(): number {
      onAdvanceRead?.();
      return advance;
    },
    contours: [
      [
        { start: [0, 0], control: [w / 2, 0], end: [w, 0] },
        { start: [w, 0], control: [w, h / 2], end: [w, h] },
        { start: [w, h], control: [w / 2, h], end: [0, h] },
        { start: [0, h], control: [0, h / 2], end: [0, 0] },
      ],
    ],
  };
  return glyph;
}

function makeFont(onAdvanceRead?: () => void, onGlyphsRead?: () => void): IAutoMovieFont {
  const glyphList: IAutoMovieFontGlyph[] = [
    makeSquareGlyph(32, 250, onAdvanceRead), // space
    makeSquareGlyph(45, 300, onAdvanceRead), // '-'
    makeSquareGlyph(65, 600, onAdvanceRead), // 'A'
    makeSquareGlyph(86, 600, onAdvanceRead), // 'V'
    makeSquareGlyph(97, 500, onAdvanceRead), // 'a'
  ];
  return {
    unitsPerEm: 1000,
    ascender: 800,
    descender: -200,
    lineGap: 0,
    fsType: null,
    names: { family: null, licenseDescription: null, licenseUrl: null },
    get glyphs(): IAutoMovieFontGlyph[] {
      onGlyphsRead?.();
      return glyphList;
    },
    kerning: [
      { left: 65, right: 86, value: -200 }, // 'A' + 'V'
      { left: 45, right: 65, value: -150 }, // '-' + 'A'
    ],
  };
}

describe("typography-layout Q4 and Q19", (): void => {
  test("layoutText scales linearly in pieces per line and preserves kerning across piece breaks", (): void => {
    let reads10: number = 0;
    const font10 = makeFont(() => {
      ++reads10;
    });
    const text10: string = Array.from({ length: 10 }, () => "aa").join(" ");
    const res10 = layoutText({
      text: text10,
      font: font10,
      size: 1,
      box: { width: 100, height: 10 },
    });
    assert.equal(res10.success, true);

    let reads20: number = 0;
    const font20 = makeFont(() => {
      ++reads20;
    });
    const text20: string = Array.from({ length: 20 }, () => "aa").join(" ");
    const res20 = layoutText({
      text: text20,
      font: font20,
      size: 1,
      box: { width: 100, height: 10 },
    });
    assert.equal(res20.success, true);

    // Linear piece accumulation: doubling pieces from 10 to 20 at most ~2.2x advance reads.
    // Old quadratic breakTextLines + triple setLine reads ~3.4x+ (and > 400 reads for 20 pieces).
    assert.ok(
      reads20 <= 120 && reads20 <= reads10 * 2.3,
      `expected linear advance reads (reads10=${reads10}, reads20=${reads20})`,
    );

    // Positive control: kerning pair across a breakable boundary ('-' then 'A', kern = -150).
    // Width of "A-A" = 0.6 + 0.3 + (-0.15) + 0.6 = 1.35 m; without kerning it would be 1.50 m > 1.40 m.
    const kernRes = layoutText({
      text: "A-A",
      font: makeFont(),
      size: 1,
      box: { width: 1.4, height: 10 },
    });
    assert.equal(kernRes.success, true);
    assert.equal(kernRes.value!.lines.length, 1);
    assert.ok(Math.abs(kernRes.value!.lines[0]!.width - 1.35) < 1e-9);
    assert.ok(Math.abs(kernRes.value!.glyphs[2]!.x - 0.75) < 1e-9);
  });

  test("buildTextGeometry builds font face maps once across shapeText and layoutText", (): void => {
    let glyphsReads: number = 0;
    const font = makeFont(undefined, () => {
      ++glyphsReads;
    });
    const res = buildTextGeometry({
      text: "AV",
      font,
      size: 1,
      box: { width: 10, height: 10 },
      tolerance: 0.01,
    });
    assert.equal(res.success, true);
    assert.equal(glyphsReads, 1, `expected font.glyphs to be indexed once, got ${glyphsReads}`);
  });

  test("layoutText packs kerning pairs numerically and skips ignorables without altering metrics", (): void => {
    const withKern = layoutText({
      text: "AV\u200BAV",
      font: makeFont(),
      size: 1,
      box: { width: 10, height: 10 },
    });
    assert.equal(withKern.success, true);
    // "AV" + "AV" = 4 glyphs (ZWSP ignored): 0.6 + (-0.2) + 0.6 + 0.6 + (-0.2) + 0.6 = 2.0 m.
    assert.equal(withKern.value!.glyphs.length, 4);
    assert.ok(Math.abs(withKern.value!.lines[0]!.width - 2.0) < 1e-9);

    const noKernFont: IAutoMovieFont = { ...makeFont(), kerning: [] };
    const noKern = layoutText({
      text: "AV",
      font: noKernFont,
      size: 1,
      box: { width: 10, height: 10 },
    });
    assert.equal(noKern.success, true);
    assert.ok(Math.abs(noKern.value!.lines[0]!.width - 1.2) < 1e-9);
  });
});

/** What a layout has to give, in whole font units. */
interface IWholeLines {
  lines: { width: number; glyphs: { codePoint: number; x: number }[] }[];
  wide: string[];
  missing: number[];
}

/**
 * Fill lines by measuring each whole candidate line anew. A piece is a word with
 * the space or the hyphen after it, and no line may break elsewhere.
 */
function fillWholeLines(font: IAutoMovieFont, pieces: readonly string[], room: number): IWholeLines {
  const glyphs = new Map(font.glyphs.map((glyph) => [glyph.codePoint, glyph]));
  const kerning = new Map(font.kerning.map(({ left, right, value }) => [`${left} ${right}`, value]));
  const measure = (text: string): IWholeLines["lines"][number] => {
    const line: IWholeLines["lines"][number] = { width: 0, glyphs: [] };
    for (const character of text) {
      const codePoint: number = character.codePointAt(0)!;
      const glyph = glyphs.get(codePoint);
      if (glyph === undefined) continue;
      const before = line.glyphs.at(-1);
      if (before !== undefined) line.width += kerning.get(`${before.codePoint} ${codePoint}`) ?? 0;
      line.glyphs.push({ codePoint, x: line.width });
      line.width += glyph.advance;
    }
    return line;
  };
  const texts: string[] = [];
  for (const piece of pieces) {
    const candidate: string = (texts.at(-1) ?? "") + piece;
    if (texts.length !== 0 && measure(candidate.trimEnd()).width <= room) texts[texts.length - 1] = candidate;
    else texts.push(piece);
  }
  const drawn: string[] = texts.map((text) => text.trimEnd());
  const lines = drawn.map(measure);
  return {
    lines,
    wide: drawn.filter((_, at) => lines[at]!.width > room),
    missing: [...new Set(Array.from(drawn.join(""), (character) => character.codePointAt(0)!))]
      .filter((codePoint) => !glyphs.has(codePoint)),
  };
}

describe("layoutText against whole candidate lines", (): void => {
  test("lines, places and ordered findings agree in boxes of whole units", (): void => {
    const random: () => number = makeRng(0x1a7e);
    const font: IAutoMovieFont = makeFont();
    let wrapped: number = 0;
    let told: number = 0;
    for (let round: number = 0; round < 300; ++round) {
      const count: number = 1 + Math.floor(8 * random());
      const pieces: string[] = Array.from({ length: count }, (_, at: number): string => {
        // The font maps neither y nor z.
        const word: string = Array.from({ length: 1 + Math.floor(5 * random()) },
          (): string => "aaAAVVyz"[Math.floor(8 * random())]!).join("");
        return at === count - 1 ? word : word + (random() < 0.5 ? " " : "-");
      });
      // Advances and kerning are multiples of 50 units, so many lines end at the edge.
      const room: number = 50 * (1 + Math.floor(100 * random()));
      const expected: IWholeLines = fillWholeLines(font, pieces, room);
      const actual = layoutText({ font, text: pieces.join(""), size: 1, box: { width: room / 1000, height: 100 } });
      const { lines, glyphs } = actual.value!;
      assert.equal(lines.length, expected.lines.length);
      // At most 48 letters add an advance and a kerning, each rounded within a line below 64 m.
      const rounding: number = ulps(32, 5 * 48);
      for (const [at, line] of expected.lines.entries()) {
        assert.ok(nclose(lines[at]!.width, line.width / 1000, rounding));
        const set = glyphs.filter((glyph) => glyph.line === at);
        assert.deepEqual(set.map(({ codePoint }) => codePoint), line.glyphs.map(({ codePoint }) => codePoint));
        for (const [k, { x }] of line.glyphs.entries())
          assert.ok(nclose(set[k]!.x, x / 1000, rounding));
      }
      const errors = actual.success ? [] : actual.errors;
      assert.deepEqual(errors.map(({ value }) => {
        const { word, codePoint } = value as { word?: string; codePoint?: number };
        return word ?? codePoint;
      }), [...expected.wide, ...expected.missing]);
      if (lines.length > 1) ++wrapped;
      if (expected.wide.length !== 0 && expected.missing.length !== 0) ++told;
    }
    assert.ok(wrapped > 0 && told > 0);
  });

  test("a line reads each advance twice at most, where measuring whole candidates reads more", (): void => {
    for (const count of [10, 20]) {
      let reads: number = 0;
      const font: IAutoMovieFont = makeFont(() => { ++reads; });
      const pieces: string[] = Array.from({ length: count }, (_, at) => at === count - 1 ? "aa" : "aa ");
      const text: string = pieces.join("");
      const actual = layoutText({ font, text, size: 1, box: { width: 100, height: 10 } });
      assert.ok(actual.success);
      const bound: number = 2 * text.length;
      assert.ok(reads > 0 && reads <= bound, `${reads} of ${bound}`);
      reads = 0;
      const expected: IWholeLines = fillWholeLines(font, pieces, 100_000);
      assert.ok(reads > bound, `${reads} of ${bound}`);
      assert.ok(nclose(actual.value.lines[0]!.width, expected.lines[0]!.width / 1000, ulps(32, 5 * text.length)));
    }
  });

  test("a line as wide as its box fits, also when its kerning takes back a wider sum", (): void => {
    const font: IAutoMovieFont = {
      ...makeFont(),
      glyphs: [makeSquareGlyph(97, 100), makeSquareGlyph(88, 1e9), makeSquareGlyph(89, 0)],
      kerning: [{ left: 88, right: 89, value: -1e9 }],
    };
    const fits = (text: string, width: number): boolean =>
      layoutText({ font, text, size: 1, box: { width, height: 10 } }).success;
    for (let count: number = 1; count <= 9; ++count)
      for (const tail of ["", "XY"]) {
        const text: string = "a".repeat(count) + tail;
        assert.ok(fits(text, count / 10), text);
        assert.ok(!fits(text, count / 10 - 1e-6), text);
      }
  });
});
