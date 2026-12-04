import type {
  AutoMovieVector2Tuple,
  IAutoMovieFont,
  IAutoMovieFontGlyph,
  IAutoMovieFontSegment,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  syntheticTrueTypeFont,
} from "../../../../test/src/features/internal/syntheticTrueTypeFont";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestFont } from "../index";

describe("AutoMovieIngestFont.decode", (): void => {
  test("decodes the authored font metrics, outlines, kerning and names", (): void => {
    const font: IAutoMovieFont = AutoMovieIngestFont.decode(
      syntheticTrueTypeFont(),
    );
    function glyph(codePoint: number): IAutoMovieFontGlyph {
      return font.glyphs.find(
        (g: IAutoMovieFontGlyph): boolean => g.codePoint === codePoint,
      )!;
    }

    // 1. Metrics and names.
    assert.deepEqual(
      [font.unitsPerEm, font.ascender, font.descender, font.lineGap, font.fsType],
      [1000, 800, -200, 0, 8],
      "metrics",
    );
    assert.deepEqual(
      font.names,
      {
      family: "Synthetic Block",
      licenseDescription: "Built in test code; no rights reserved",
      licenseUrl: "urn:automovie:synthetic-font",
    },
      "names",
    );

    // 2. Advances and kerning.
    assert.deepEqual(
      [0x20, 0x4c, 0x4f].map((c: number): number => glyph(c).advance),
      [250, 600, 700],
      "advances",
    );
    assert.deepEqual(
      font.kerning,
      [
      { left: 0x4c, right: 0x4f, value: -50 },
    ],
      "kerning by code point",
    );
    assert.deepEqual(
      font.glyphs.map((g: IAutoMovieFontGlyph): number => g.codePoint),
      [0x20, 0x2b, 0x2e, 0x4c, 0x4f, 0xd6],
      "mapped code points in order",
    );

    // 3. L: six straight segments.
    const L: IAutoMovieFontSegment[][] = glyph(0x4c).contours;
    assert.equal(L.length, 1, "L has one contour");
    assert.deepEqual(
      L[0]!.map((s: IAutoMovieFontSegment): AutoMovieVector2Tuple => s.start),
      [
        [100, 0],
        [100, 700],
        [200, 700],
        [200, 100],
        [500, 100],
        [500, 0],
      ],
      "L passes through its written points",
    );
    assert.ok(
      L[0]!.every(
        (s: IAutoMovieFontSegment): boolean =>
          s.control[0] === (s.start[0] + s.end[0]) / 2 &&
          s.control[1] === (s.start[1] + s.end[1]) / 2,
      ),
      "L is straight: controls at midpoints",
    );

    // 4. O: outer and hole of opposite winding with exact arc areas.
    const O: IAutoMovieFontSegment[][] = glyph(0x4f).contours;
    const areas: number[] = O.map(area);
    assert.equal(O.length, 2, "O has two contours");
    assert.ok(
      Math.sign(areas[0]!) === -Math.sign(areas[1]!),
      "O's contours wind oppositely",
    );
    assert.ok(
      nclose(Math.abs(areas[0]!), 350000, 1e-6) &&
        nclose(Math.abs(areas[1]!), 100000, 1e-6),
      "O's areas are those of its corner arcs",
    );

    // 5. The dot starts at an implied midpoint.
    const dot: IAutoMovieFontSegment[][] = glyph(0x2e).contours;
    assert.deepEqual(
      dot[0]![0],
      {
      start: [50, 0],
      control: [0, 0],
      end: [0, 50],
    },
      "dot first segment",
    );
    assert.equal(dot[0]!.length, 4, "dot has four arcs");

    // 6. The composite equals its transformed components.
    const map: (
      f: (p: AutoMovieVector2Tuple) => AutoMovieVector2Tuple,
    ) => (c: IAutoMovieFontSegment[]) => IAutoMovieFontSegment[] =
      (f: (p: AutoMovieVector2Tuple) => AutoMovieVector2Tuple) =>
      (c: IAutoMovieFontSegment[]): IAutoMovieFontSegment[] =>
        c.map(
          (s: IAutoMovieFontSegment): IAutoMovieFontSegment => ({
            start: f(s.start),
            control: f(s.control),
            end: f(s.end),
          }),
        );
    assert.deepEqual(
      glyph(0xd6).contours,
      [
        ...O,
        ...dot.map(
          map(
            ([x, y]: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [
              0.5 * x + 150,
              y + 760,
            ],
          ),
        ),
        ...dot.map(
          map(
            ([x, y]: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [
              x + 0.25 * y + 450,
              y + 760,
            ],
          ),
        ),
      ],
      "Ö is O and two transformed dots",
    );

    // 7. Format 12 and repeat decoding.
    assert.deepEqual(
      AutoMovieIngestFont.decode(syntheticTrueTypeFont({ cmapFormat: 12 })),
      font,
      "format 12 cmap decodes the same record",
    );
    assert.deepEqual(
      AutoMovieIngestFont.decode(syntheticTrueTypeFont()),
      font,
      "same bytes, same record",
    );
  });

  test("refuses unsupported font tags and out-of-bounds table data", (): void => {
    function tagged(tag: string): Uint8Array {
      const bytes: Uint8Array = syntheticTrueTypeFont();
      for (let at: number = 0; at < 4; ++at) bytes[at] = tag.charCodeAt(at);
      return bytes;
    }
    for (const [tag, words] of [
      ["OTTO", "CFF outlines"],
      ["ttcf", "font collection"],
      ["wOFF", "a WOFF font"],
      ["wOF2", "a WOFF2 font"],
      ["abcd", "not a TrueType font"],
    ] as const)
      assert.ok(
        throwsError(
          (): unknown => AutoMovieIngestFont.decode(tagged(tag)),
          words,
        ),
        `sfnt tag ${tag} refuses`,
      );

    for (const table of ["head", "hhea", "maxp", "cmap", "hmtx", "loca", "glyf"])
      assert.ok(
        throwsError(
          (): unknown =>
            AutoMovieIngestFont.decode(syntheticTrueTypeFont({ omit: table })),
          `missing required table "${table}"`,
        ),
        `missing ${table} refuses`,
      );

    const whole: Uint8Array = syntheticTrueTypeFont();
    assert.ok(
      throwsError(
        (): unknown =>
          AutoMovieIngestFont.decode(whole.subarray(0, whole.length - 4)),
        "lies outside the",
      ),
      "a table outside the bytes refuses",
    );
    for (const [table, length] of [
      ["hmtx", 0],
      ["cmap", 12],
      ["name", 6],
    ] as const) {
      const bytes: Uint8Array = syntheticTrueTypeFont();
      const view: DataView = new DataView(bytes.buffer);
      view.setUint32(recordOf(view, table) + 12, length);
      assert.throws(
        () => AutoMovieIngestFont.decode(bytes),
        new RegExp(table, "u"),
      );
    }
    for (const format of [4, 12] as const) {
      const bytes: Uint8Array = syntheticTrueTypeFont({ cmapFormat: format });
      const view: DataView = new DataView(bytes.buffer);
      const cmap: number = view.getUint32(recordOf(view, "cmap") + 8);
      const subtable: number = cmap + view.getUint32(cmap + 8);
      if (format === 4) view.setUint16(subtable + 2, 14);
      else view.setUint32(subtable + 4, 16);
      assert.throws(() => AutoMovieIngestFont.decode(bytes), /cmap format/);
    }
    const shortKern: Uint8Array = syntheticTrueTypeFont();
    const kernView: DataView = new DataView(shortKern.buffer);
    const kern: number = kernView.getUint32(recordOf(kernView, "kern") + 8);
    kernView.setUint16(kern + 4 + 2, 6);
    assert.throws(() => AutoMovieIngestFont.decode(shortKern), /kern format/);

    assert.ok(
      throwsError(
        (): unknown =>
          AutoMovieIngestFont.decode(
            syntheticTrueTypeFont({ locaPastGlyf: true }),
          ),
        "past the end of the",
      ),
      "a loca offset one byte past glyf refuses",
    );
    assert.ok(
      throwsError(
        (): unknown =>
          AutoMovieIngestFont.decode(
            syntheticTrueTypeFont({ selfComponent: true }),
          ),
        "contains itself",
      ),
      "a composite citing itself refuses",
    );
    assert.ok(
      !throwsError((): unknown => AutoMovieIngestFont.decode(whole)),
      "the unaltered font decodes",
    );
  });
});

/**
 * Exact signed area of a closed chain of quadratic arcs: the shoelace area of
 * its on-curve chain plus, per arc, two thirds of the signed triangle its
 * control makes with the chord.
 */
function area(contour: IAutoMovieFontSegment[]): number {
  let total: number = 0;
  for (const { start, control, end } of contour) {
    total += (start[0] * end[1] - end[0] * start[1]) / 2;
    total +=
      ((2 / 3) *
        ((control[0] - start[0]) * (end[1] - start[1]) -
          (control[1] - start[1]) * (end[0] - start[0]))) /
      2;
  }
  return total;
}

function recordOf(font: DataView, tag: string): number {
  for (let index: number = 0; index < font.getUint16(4); ++index) {
    const record: number = 12 + index * 16;
    const name: string = String.fromCharCode(
      font.getUint8(record),
      font.getUint8(record + 1),
      font.getUint8(record + 2),
      font.getUint8(record + 3),
    );
    if (name === tag) return record;
  }
  throw new Error(`Missing synthetic font table "${tag}".`);
}
