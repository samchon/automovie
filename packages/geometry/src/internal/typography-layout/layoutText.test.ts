import type { IAutoMovieFont, IAutoMovieFontGlyph } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
