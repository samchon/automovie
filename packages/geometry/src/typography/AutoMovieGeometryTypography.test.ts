import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import type { AutoMovieVector2Tuple, IAutoMovieConstraintError, IAutoMovieFont, IAutoMovieFontGlyph, IAutoMovieFontSegment, IAutoMovieGeometryError, IAutoMovieLayoutText, IAutoMovieMesh, IAutoMovieResult, IAutoMovieTessellation } from "@automovie/interface";
import { describe, test } from "vitest";
import { syntheticFont } from "../internal/test/engine/syntheticFont";
import { AutoMovieGeometryTypography } from "./AutoMovieGeometryTypography";

/** The value of an operation that has nothing to tell. */
function whole<T>(result: IAutoMovieResult<T, IAutoMovieConstraintError | IAutoMovieGeometryError, unknown>): T {
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}

/** Distance from a point to a closed segment. */
function distanceToSegment(
  p: AutoMovieVector2Tuple,
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
): number {
  const dx: number = b[0] - a[0];
  const dy: number = b[1] - a[1];
  const t: number = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy),
    ),
  );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Signed shoelace area of a closed ring. */
function shoelace(ring: AutoMovieVector2Tuple[]): number {
  let twice: number = 0;
  for (let i: number = 0; i < ring.length; ++i) {
    const a: AutoMovieVector2Tuple = ring[i]!;
    const b: AutoMovieVector2Tuple = ring[(i + 1) % ring.length]!;
    twice += a[0] * b[1] - b[0] * a[1];
  }
  return twice / 2;
}

/** Signed XY area of each triangle of a mesh. */
function triangleAreas(mesh: IAutoMovieTessellation): number[] {
  const areas: number[] = [];
  const p: number[] = mesh.positions;
  for (let at: number = 0; at < mesh.indices.length; at += 3) {
    const [a, b, c]: [number, number, number] = [
      mesh.indices[at]! * 3,
      mesh.indices[at + 1]! * 3,
      mesh.indices[at + 2]! * 3,
    ];
    areas.push(
      ((p[b]! - p[a]!) * (p[c + 1]! - p[a + 1]!) -
        (p[b + 1]! - p[a + 1]!) * (p[c]! - p[a]!)) /
        2,
    );
  }
  return areas;
}

/** Bitwise equality of two number lists. */
function same(a: readonly number[], b: readonly number[]): boolean {
  return (
    a.length === b.length &&
    a.every((v: number, i: number): boolean => Object.is(v, b[i]))
  );
}

describe("AutoMovieGeometryTypography", (): void => {
  /**
   * Glyph outlines flatten within their chord tolerance and triangulate to
   * exactly their ink.
   *
   * Scenarios:
   *
   * 1. A quadratic with |P0 − 2P1 + P2| = 0.03 m at a 0.05 mm tolerance takes
   *    ⌈√(0.03 / 0.0002)⌉ = 13 steps, and its arc departs from the chords by at
   *    most 0.03 / (4 × 169) m = 0.044 mm, measured at 1000 samples per step.
   * 2. The triangulated `O` at 1 m per em covers its flattened outer ring's area
   *    minus its hole's within 10⁻⁹ relative error, and lies within the
   *    flattening bound of the exact 0.25 m² of its arcs.
   * 3. The `+`, two crossing bars of 0.06 m² with 0.01 m² in common, is one solid
   *    shape of 0.11 m². A contour wound twice around itself is solid too, and one
   *    wound against the contour around it is a hole.
   * 4. Every triangle of "LO" faces `+z` with positive area, and every normal is
   *    `+z`.
   * 5. The same inputs give identical buffers on two runs.
   */
  test("glyph outlines flatten within their chord tolerance and triangulate to exactly their ink", (): void => {
    // 1. Flattening bound.
    const p0: AutoMovieVector2Tuple = [0, 0];
    const p1: AutoMovieVector2Tuple = [0.1, 0.015];
    const p2: AutoMovieVector2Tuple = [0.2, 0];
    const tolerance: number = 0.00005;
    const chords: AutoMovieVector2Tuple[] =
      AutoMovieGeometryTypography.flattenQuadratic(p0, p1, p2, tolerance);
    assert.deepEqual(chords.length - 1, 13, "13 steps");
    const bound: number = 0.03 / (4 * 169);
    let worst: number = 0;
    for (let step: number = 0; step < 13; ++step)
      for (let sample: number = 0; sample <= 1000; ++sample) {
        const t: number = (step + sample / 1000) / 13;
        const u: number = 1 - t;
        const point: AutoMovieVector2Tuple = [
          u * u * p0[0] + 2 * t * u * p1[0] + t * t * p2[0],
          u * u * p0[1] + 2 * t * u * p1[1] + t * t * p2[1],
        ];
        worst = Math.max(
          worst,
          distanceToSegment(point, chords[step]!, chords[step + 1]!),
        );
      }
    assert.ok(worst <= bound + 1e-15 && worst > 0.9 * bound, "chord deviation within 0.044 mm");

    // 2. The O covers outer minus hole.
    const font: IAutoMovieFont = syntheticFont();
    function build(text: string): IAutoMovieTessellation {
      return whole(AutoMovieGeometryTypography.prepareTextGeometry({
        font,
        text,
        size: 1,
        box: { width: 2, height: 1 },
        tolerance,
      }));
    }
    const o: IAutoMovieTessellation = build("O");
    const glyph: IAutoMovieFontGlyph = font.glyphs.find(
      (g: IAutoMovieFontGlyph): boolean => g.codePoint === 0x4f,
    )!;
    const rings: number[] = glyph.contours.map(
      (contour: IAutoMovieFontSegment[]): number => {
        const ring: AutoMovieVector2Tuple[] = contour.flatMap(
          (s: IAutoMovieFontSegment): AutoMovieVector2Tuple[] =>
            AutoMovieGeometryTypography.flattenQuadratic(
              [s.start[0] / 1000, s.start[1] / 1000],
              [s.control[0] / 1000, s.control[1] / 1000],
              [s.end[0] / 1000, s.end[1] / 1000],
              tolerance,
            ).slice(0, -1),
        );
        return Math.abs(shoelace(ring));
      },
    );
    const covered: number = triangleAreas(o).reduce(
      (a: number, b: number): number => a + b,
      0,
    );
    assert.ok(Math.abs(covered - (rings[0]! - rings[1]!)) <= 1e-9 * covered, "O covers outer minus hole");
    assert.ok(nclose(covered, 0.25, (2.6 + 1.4) * tolerance), "O within the flattening bound of its exact area");

    // 3. Crossing contours.
    const ink = (mesh: IAutoMovieTessellation): number =>
      triangleAreas(mesh).reduce((a: number, b: number): number => a + b, 0);
    const plus: IAutoMovieTessellation = build("+");
    assert.ok(nclose(ink(plus), 0.11, ulps(0.11, 64, "double")), "crossing bars join");
    assert.deepEqual(plus.positions.length / 3, 12, "the joined bars have 12 corners");
    const square = (low: number, high: number, turn: 1 | -1): AutoMovieVector2Tuple[] => {
      const ring: AutoMovieVector2Tuple[] = [[low, low], [high, low], [high, high], [low, high]];
      return turn === 1 ? ring : ring.reverse();
    };
    const area = (...rings: AutoMovieVector2Tuple[][]): number =>
      whole(AutoMovieGeometryTypography.regionsOfGlyph({
        codePoint: 0x41,
        advance: 0,
        contours: rings.map((ring: AutoMovieVector2Tuple[]): IAutoMovieFontSegment[] =>
          ring.map((start: AutoMovieVector2Tuple, at: number): IAutoMovieFontSegment => {
            const end: AutoMovieVector2Tuple = ring[(at + 1) % ring.length]!;
            return { start, control: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], end };
          })),
      }, 1, tolerance)).reduce((sum: number, { outer, holes }): number =>
        [outer, ...(holes ?? [])].reduce((rest: number, ring, at: number): number => {
          const size: number = Math.abs(shoelace(ring.map(({ x, y }): AutoMovieVector2Tuple => [x, y])));
          return at === 0 ? rest + size : rest - size;
        }, sum), 0);
    assert.equal(area(square(0, 4, 1), square(1, 2, -1)), 15, "a contour against its surrounding is a hole");
    assert.equal(area(square(0, 4, 1), square(1, 2, 1)), 16, "a contour along its surrounding is solid");
    assert.equal(area(square(0, 4, 1), square(2, 6, 1)), 28, "overlapping strokes count once");
    assert.equal(area([...square(0, 4, 1), ...square(0, 2, 1)]), 16, "a contour wound twice is solid");

    // 4. Facing.
    const lo: IAutoMovieTessellation = build("LO");
    assert.ok(triangleAreas(lo).every((a: number): boolean => a > 0), "every triangle faces +z");
    assert.ok(lo.normals.every(
        (n: number, i: number): boolean => n === (i % 3 === 2 ? 1 : 0),
      ), "every normal is +z");

    // 5. Determinism.
    const again: IAutoMovieTessellation = build("LO");
    assert.ok(same(lo.positions, again.positions) &&
        same(lo.indices, again.indices) &&
        same(lo.normals, again.normals), "identical buffers");
  });

  /**
   * Raised lettering is a closed solid per letter whose volume is its ink area
   * times its depth, rising from the face.
   *
   * Scenarios:
   *
   * 1. The extruded `L` at 1 m per em and 0.01 m deep has volume 0.1 m² × 0.01 m =
   *    0.001 m³, the area its six written corners enclose times the depth, within
   *    10⁻⁹ relative error.
   * 2. Its z extent runs from 0 to the depth.
   * 3. A zero depth gives no solid and says so.
   * 4. The same inputs give identical buffers on two runs.
   * 5. A letter that no font has is told, and the others are raised.
   */
  test("raised lettering is a closed solid per letter whose volume is its ink area times its depth, rising from the face", (): void => {
    const font: IAutoMovieFont = syntheticFont();
    function letter(depth: number, text: string = "L"): ReturnType<typeof AutoMovieGeometryTypography.buildRaisedLettering> {
      return AutoMovieGeometryTypography.buildRaisedLettering({
        font,
        text,
        size: 1,
        box: { width: 1, height: 1 },
        tolerance: 0.00005,
        depth,
      });
    }
    const mesh: IAutoMovieMesh = whole(letter(0.01));

    // 1. Volume by the divergence theorem.
    let volume: number = 0;
    const p: number[] = Array.from(mesh.positions);
    const indices: ArrayLike<number> = mesh.indices!;
    for (let at: number = 0; at < indices.length; at += 3) {
      const [a, b, c]: [number, number, number] = [
        indices[at]! * 3,
        indices[at + 1]! * 3,
        indices[at + 2]! * 3,
      ];
      volume +=
        (p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) -
          p[a + 1]! * (p[b]! * p[c + 2]! - p[b + 2]! * p[c]!) +
          p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!)) /
        6;
    }
    assert.ok(nclose(volume, 0.001, ulps(0.005, 256)), "volume is area times depth");

    // 2. Rises from the face.
    const zs: number[] = p.filter((_: number, i: number): boolean => i % 3 === 2);
    assert.ok(nclose(Math.min(...zs), 0, ulps(0.01, 2)) && nclose(Math.max(...zs), 0.01, ulps(0.01, 2)), "z spans 0 to the depth");

    // 3. No depth.
    const flat = letter(0);
    assert.ok(!flat.success && flat.value === null);
    assert.deepEqual(flat.errors.map(({ path }) => path), ["$input.depth"]);

    // 4. Determinism.
    const again: IAutoMovieMesh = whole(letter(0.01));
    assert.ok(again.positions.length === p.length &&
        again.positions.every((v: number, i: number): boolean =>
          Object.is(v, p[i]),
        ) &&
        again.indices!.every((v: number, i: number): boolean =>
          Object.is(v, indices[i]),
        ), "identical buffers");

    // 5. A letter without a glyph.
    const part = letter(0.01, "LZ");
    assert.ok(!part.success);
    assert.match(part.errors[0]!.reason, /U\+005A/u);
    assert.deepEqual(part.value, mesh);
  });

  /**
   * Text layout advances glyphs by advance plus kerning, wraps at spaces, stacks
   * lines from one ascender below the box top, and tells what it cannot set.
   *
   * The font has units per em 1000, ascender 800, descender −200, line gap 0, `L`
   * advancing 600, `O` 700, space 250 and an L–O kerning pair of −50.
   *
   * Scenarios:
   *
   * 1. "LO" at 0.1 m is (600 − 50 + 700) × 0.1 / 1000 = 0.125 m wide: `O` starts at
   *    0.055 m, and the first baseline is 0.2 − 0.08 = 0.12 m in a 0.2 m box.
   * 2. Aligned to the end of a 0.13 m box `L` starts at 0.005 m, and centred at
   *    0.0025 m.
   * 3. In a 0.12 m box "LO" is set past it and told as wider; 0.13 m holds it.
   * 4. A code point the font does not map is left out and told as `U+005A`.
   * 5. "L L" (0.145 m) in a 0.1 m box wraps at its space into two lines whose
   *    baselines are 0.1 m apart; a 0.2 m box holds them exactly and a 0.19 m box
   *    is told as overflowed in its height.
   * 6. `\n` breaks a line, and a line height of 1.5 spaces the baselines 0.15 m
   *    apart.
   * 7. A code point that `font` does not map comes from the first fallback that
   *    maps it, at the scale of that font and without kerning between the two.
   * 8. Ideographs break anywhere but before a closing mark.
   * 9. Letters that join, run from right to left or carry separate marks need
   *    shaping; a mark that composes with its letter does not.
   */
  test("text layout advances glyphs by advance plus kerning, wraps at spaces, stacks lines from one ascender below the box top, and tells what it cannot set", (): void => {
    const font: IAutoMovieFont = syntheticFont();
    function lay(
      text: string,
      width: number,
      height: number,
      extra: Partial<IAutoMovieLayoutText.IProps> = {},
    ): IAutoMovieLayoutText.IResult {
      return whole(set(text, width, height, extra));
    }
    function set(
      text: string,
      width: number,
      height: number,
      extra: Partial<IAutoMovieLayoutText.IProps> = {},
    ): ReturnType<typeof AutoMovieGeometryTypography.layoutText> {
      return AutoMovieGeometryTypography.layoutText({
        font,
        text,
        size: 0.1,
        box: { width, height },
        ...extra,
      });
    }
    /** What is told, and how many glyphs are set all the same. */
    function told(result: ReturnType<typeof AutoMovieGeometryTypography.layoutText>): [string, number] {
      assert.ok(!result.success);
      return [result.errors.map(({ reason }) => reason).join("\n"), result.value!.glyphs.length];
    }

    // 1. Width, kerning and the first baseline.
    const lo: IAutoMovieLayoutText.IResult = lay("LO", 0.13, 0.2);
    assert.ok(nclose(lo.lines[0]!.width, 0.125, ulps(1, 8)), "LO is 0.125 m wide");
    assert.ok(nclose(lo.glyphs[0]!.x, 0, ulps(1, 8)) && nclose(lo.glyphs[1]!.x, 0.055, ulps(1, 8)), "O starts after L's kerned advance");
    assert.ok(nclose(lo.lines[0]!.baseline, 0.12, ulps(1, 8)) &&
        nclose(lo.glyphs[1]!.y, 0.12, ulps(1, 8)), "first baseline one ascender below the top");

    // 2. Alignment.
    assert.ok(nclose(lay("LO", 0.13, 0.2, { align: "end" }).glyphs[0]!.x, 0.005, ulps(1, 8)), "end alignment");
    assert.ok(nclose(
        lay("LO", 0.13, 0.2, { align: "center" }).glyphs[0]!.x,
        0.0025,
        ulps(1, 8),
      ), "centre alignment");

    // 3. A word wider than the box.
    const [wide, both] = told(set("LO", 0.12, 0.2));
    assert.match(wide, /wider than the/u);
    assert.equal(both, 2, "LO is set past a 0.12 m box");

    // 4. An unmapped code point.
    const [unmapped, left] = told(set("LZ", 1, 1));
    assert.match(unmapped, /U\+005A/u);
    assert.equal(left, 1, "the other letter is set");

    // 5. Wrapping and the height limit.
    const wrapped: IAutoMovieLayoutText.IResult = lay("L L", 0.1, 0.2);
    assert.deepEqual(wrapped.glyphs.map((g: IAutoMovieLayoutText.IGlyph): [number, number] => [
        g.codePoint,
        g.line,
      ]), [
        [0x4c, 0],
        [0x4c, 1],
      ], "wraps at the space");
    assert.ok(nclose(wrapped.lines[0]!.baseline - wrapped.lines[1]!.baseline, 0.1, ulps(1, 8)), "baselines one line apart");
    assert.match(told(set("L L", 0.1, 0.19))[0], /overflow/u);

    // 6. Line breaks and line height.
    const spaced: IAutoMovieLayoutText.IResult = lay("L\nO", 1, 1, {
      lineHeight: 1.5,
    });
    assert.deepEqual(spaced.lines.length, 2, "newline breaks");
    assert.ok(nclose(spaced.lines[0]!.baseline - spaced.lines[1]!.baseline, 0.15, ulps(1, 8)), "line height 1.5");

    // 7. Fallback fonts.
    const glyph = (codePoint: number): IAutoMovieFontGlyph => ({ codePoint, advance: 2000, contours: [] });
    const cjk: IAutoMovieFont = {
      ...font,
      unitsPerEm: 2000,
      glyphs: [0x4c, 0x6771, 0x4eac, 0x5854, 0x3002].map(glyph),
      kerning: [],
    };
    const mixed: IAutoMovieLayoutText.IResult = lay("L\u6771L", 1, 1, { fallbacks: [cjk] });
    assert.deepEqual(mixed.glyphs.map(({ font }): number => font), [0, 1, 0], "the first font that maps a letter draws it");
    assert.ok(nclose(mixed.glyphs[2]!.x, 0.16, ulps(0.16, 4, "double")), "0.06 m of L and one em of 0.1 m");

    // 8. Ideographs.
    const tower: IAutoMovieLayoutText.IResult = lay("\u6771\u4eac\u5854\u3002", 0.3, 1, { fallbacks: [cjk] });
    assert.deepEqual(tower.glyphs.map(({ line }): number => line), [0, 0, 1, 1], "a full stop opens no line");

    // 9. Shaping.
    const { needsShaping }: typeof AutoMovieGeometryTypography = AutoMovieGeometryTypography;
    for (const text of ["\u0633\u0644\u0627\u0645", "\u05e9\u05dc\u05d5\u05dd", "\u0915\u093f", "q\u0301"])
      assert.equal(needsShaping(text), true, text);
    for (const text of ["Lo", "e\u0301", "\u6771\ufe00", "\u1112\u1161\u11ab"])
      assert.equal(needsShaping(text), false, text);
    assert.match(told(set("\u05e9", 1, 1))[0], /right to left/u);
  });

  test("breakTextLines, validateFontSources and non-finite input guards cover wrapping, ledgers and refusals", (): void => {
    const lines = AutoMovieGeometryTypography.breakTextLines(
      "alpha beta\ngamma\u00ADdelta",
      (line): boolean => line.text.length <= 6,
    );
    assert.deepEqual(
      lines.map((l): string => l.text),
      ["alpha", "beta", "gamma\u2010", "delta"],
    );

    const issues: string[] = [];
    const collector = {
      push: (_kind: string, path: string, reason: string): void => {
        issues.push(`${path}: ${reason}`);
      },
    };
    AutoMovieGeometryTypography.validateFontSources(undefined, "$input.fonts", collector);
    assert.equal(issues.length, 0);

    const goodDigest: string = `sha256:${"a".repeat(64)}`;
    AutoMovieGeometryTypography.validateFontSources(
      [
        {
          id: "embed",
          kind: "embedded",
          data: "QUJD",
          digest: goodDigest,
          origin: "src/font.ts#build",
        },
        {
          id: "adopted",
          kind: "asset",
          asset: "fonts/main.ttf",
        },
      ],
      "$input.fonts",
      collector,
      {
        production: "p1",
        assets: [
          {
            path: "fonts/main.ttf",
            digest: goodDigest,
            license: { identifier: "MIT", url: "https://example.invalid/font" },
            uses: [{ production: "p1", consumer: { kind: "font", id: "adopted" }, reason: "Primary font" }],
          },
        ],
      },
    );
    assert.equal(issues.length, 0);

    AutoMovieGeometryTypography.validateFontSources(
      [
        { id: "dup", kind: "embedded", data: "not-base64!", digest: "bad", origin: "   " },
        { id: "dup", kind: "asset", asset: "fonts/missing.ttf" },
      ],
      "$input.fonts",
      collector,
      { production: "p1", assets: [] },
    );
    assert.ok(issues.length >= 5);

    assert.throws(
      () => AutoMovieGeometryTypography.flattenQuadratic([0, 0], [1, 1], [2, 0], NaN),
      /positive/,
    );
    const font: IAutoMovieFont = syntheticFont();
    const badSize = AutoMovieGeometryTypography.layoutText({
      text: "L",
      font,
      size: NaN,
      box: { width: 1, height: 1 },
    });
    assert.equal(badSize.success, false);
    const badDepth = AutoMovieGeometryTypography.buildRaisedLettering({
      text: "L",
      font,
      size: 0.1,
      box: { width: 1, height: 1 },
      tolerance: 0.001,
      depth: NaN,
    });
    assert.equal(badDepth.success, false);
  });
});
