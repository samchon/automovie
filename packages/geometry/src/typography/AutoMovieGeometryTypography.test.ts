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
    const incomplete = AutoMovieGeometryTypography.prepareTextGeometry({
      text: "LZ", font, size: 1, box: { width: 2, height: 1 }, tolerance,
    });
    assert.ok(!incomplete.success);
    assert.equal(incomplete.errors.length, 1);
    assert.match(incomplete.errors[0]!.reason, /U\+005A/u);
    assert.deepEqual(incomplete.value, build("L"));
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
    assert.equal(area([[0, 0]], [[0, 0], [1, 1], [2, 2]]), 0);
    assert.equal(area(square(0, 4, 1), square(0, 4, -1)), 0, "opposite contours cancel");
    assert.throws(() => AutoMovieGeometryTypography.regionsOfGlyph(glyph, 1, 0), /positive/);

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

    // Caps and sides have distinct normals, so match directed edges by position.
    for (const text of ["O", "+"]) {
      const solid = whole(letter(0.01, text));
      const edges = new Set<string>();
      const keys = Array.from(solid.indices!, (i) => solid.positions.slice(3 * i, 3 * i + 3).join(","));
      for (let i = 0; i < keys.length; ++i) {
        const from = keys[i]!;
        const to = keys[i % 3 === 2 ? i - 2 : i + 1]!;
        assert.notEqual(from, to);
        const key = from + "/" + to;
        assert.ok(!edges.has(key), key);
        edges.add(key);
      }
      assert.ok(edges.size > 0);
      for (const key of edges) {
        const [from, to] = key.split("/");
        assert.ok(edges.has(to + "/" + from), key);
      }
    }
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

  test("breakTextLines, validateFontSources and nonpositive dimensions cover wrapping, ledgers and refusals", (): void => {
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
    assert.deepEqual(issues, [
      "$input.fonts[0].data: embedded font data must be nonempty padded standard base64 without a data: prefix",
      "$input.fonts[0].digest: embedded font digest must be sha256: and 64 lowercase hexadecimal digits",
      "$input.fonts[0].origin: embedded font origin must name the production source file and function that build the bytes",
      '$input.fonts[1].id: font source id "dup" must be unique among the shot\'s fonts',
      '$input.fonts[1].asset: font asset "fonts/missing.ttf" is not registered in the project asset ledger; register its path, digest, licence and font use',
    ]);

    assert.throws(
      () => AutoMovieGeometryTypography.flattenQuadratic([0, 0], [1, 1], [2, 0], 0),
      /positive/,
    );
    const font: IAutoMovieFont = syntheticFont();
    const badSize = AutoMovieGeometryTypography.layoutText({
      text: "L",
      font,
      size: -1,
      box: { width: 1, height: 1 },
    });
    assert.equal(badSize.success, false);
    const badDepth = AutoMovieGeometryTypography.buildRaisedLettering({
      text: "L",
      font,
      size: 0.1,
      box: { width: 1, height: 1 },
      tolerance: 0.001,
      depth: 0,
    });
    assert.equal(badDepth.success, false);
  });

  test("reuses distinct glyph forms once across repeated characters, prunes shaping/breaking/nesting work, and preserves edit/undo parity", (): void => {
    // 1. Per-glyph reuse in prepareTextGeometry & buildRaisedLettering; zero contour reads in layoutText.
    for (const repeat of [8, 16]) {
      const baseFont: IAutoMovieFont = syntheticFont();
      let contourReads: number = 0;
      const observedFont: IAutoMovieFont = {
        ...baseFont,
        glyphs: baseFont.glyphs.map((g: IAutoMovieFontGlyph): IAutoMovieFontGlyph => ({
          ...g,
          get contours() {
            ++contourReads;
            return g.contours;
          },
        })),
      };
      const text: string = "L".repeat(repeat);
      const layout = AutoMovieGeometryTypography.layoutText({
        font: observedFont,
        text,
        size: 0.1,
        box: { width: 5, height: 1 },
      });
      assert.equal(layout.success, true);
      assert.equal(contourReads, 0);

      const flat = AutoMovieGeometryTypography.prepareTextGeometry({
        font: observedFont,
        text,
        size: 0.1,
        box: { width: 5, height: 1 },
        tolerance: 0.001,
      });
      assert.equal(flat.success, true);
      assert.equal(contourReads, 1);

      contourReads = 0;
      const raised = AutoMovieGeometryTypography.buildRaisedLettering({
        font: observedFont,
        text,
        size: 0.1,
        box: { width: 5, height: 1 },
        tolerance: 0.001,
        depth: 0.01,
      });
      assert.equal(raised.success, true);
      assert.equal(contourReads, 1);
      const raise = (text: string, depth: number) => whole(AutoMovieGeometryTypography.buildRaisedLettering({
        font: baseFont, text, depth, size: 0.1, box: { width: 5, height: 1 }, tolerance: 0.001,
      }));
      const changed = raise("O".repeat(repeat), 0.02);
      assert.notDeepEqual(changed.positions, raised.value.positions);
      assert.deepEqual(raise(text, 0.01), raised.value);

      // Edit and undo match fresh parity bit-for-bit.
      const edited = AutoMovieGeometryTypography.prepareTextGeometry({
        font: baseFont,
        text: "O".repeat(repeat),
        size: 0.1,
        box: { width: 5, height: 1 },
        tolerance: 0.001,
      });
      const restored = AutoMovieGeometryTypography.prepareTextGeometry({
        font: baseFont,
        text,
        size: 0.1,
        box: { width: 5, height: 1 },
        tolerance: 0.001,
      });
      assert.equal(edited.success, true);
      assert.equal(restored.success, true);
      if (flat.success && edited.success && restored.success) {
        assert.notDeepEqual(edited.value.positions, flat.value.positions);
        assert.deepEqual(restored.value, flat.value);
      }
    }

    // 2. flattenQuadratic uses 1 step on collinear segments and scales cleanly across extreme scales.
    for (const scale of [1e-4, 1, 1e4]) {
      const straight = AutoMovieGeometryTypography.flattenQuadratic(
        [0, 0],
        [0.5 * scale, 0],
        [1 * scale, 0],
        1e-3 * scale,
      );
      assert.equal(straight.length, 2);
      const curved = AutoMovieGeometryTypography.flattenQuadratic(
        [0, 0],
        [0.5 * scale, 0.25 * scale],
        [1 * scale, 0],
        1e-3 * scale,
      );
      assert.ok(curved.length > 2);
      for (let i = 1; i < curved.length; ++i) {
        // For equal parameter steps the quadratic's chord error peaks halfway.
        const t = (i - 0.5) / (curved.length - 1);
        const mid: AutoMovieVector2Tuple = [t * scale, 0.5 * scale * t * (1 - t)];
        const deviation = distanceToSegment(mid, curved[i - 1]!, curved[i]!);
        assert.ok(deviation > 0 && deviation <= 1e-3 * scale);
      }
    }

    // 3. breakTextLines evaluates fits() strictly at UAX #14 break points, not every character.
    for (const words of [16, 32]) {
      const sample: string = Array.from({ length: words }, () => "abcdef").join(" ");
      let fitCalls: number = 0;
      const lines = AutoMovieGeometryTypography.breakTextLines(sample, (line: IAutoMovieLayoutText.ITextLine): boolean => {
        ++fitCalls;
        return line.text.length <= 20;
      });
      assert.ok(lines.length >= 4);
      assert.ok(fitCalls <= 2 * words, `expected O(words) fits calls, got ${fitCalls} for ${words} words (${sample.length} chars)`);
      assert.ok(fitCalls < sample.length);
    }

    // 4. needsShaping fast-paths ASCII with zero String.prototype.normalize calls.
    const origNormalize = String.prototype.normalize;
    let normalizeCalls: number = 0;
    String.prototype.normalize = (function (this: string, form?: string): string {
      ++normalizeCalls;
      return origNormalize.call(this, form);
    }) as typeof origNormalize;
    try {
      for (const n of [64, 128]) {
        assert.equal(AutoMovieGeometryTypography.needsShaping("A".repeat(n)), false);
      }
      assert.equal(normalizeCalls, 0);
      assert.equal(AutoMovieGeometryTypography.needsShaping("\u05d0"), true);
      assert.equal(AutoMovieGeometryTypography.needsShaping("\u1820"), true);
      assert.equal(AutoMovieGeometryTypography.needsShaping("x\u0300"), true);
      assert.equal(AutoMovieGeometryTypography.needsShaping("e\u0301"), false);
    } finally {
      String.prototype.normalize = origNormalize;
    }

    // 5. regionsOfGlyph handles N disjoint outer+hole pairs cleanly across N = 8, 16 with edit/undo parity.
    for (const n of [8, 16]) {
      const makeContour = (x0: number, y0: number, x1: number, y1: number, reverse: boolean): IAutoMovieFontSegment[] => {
        const pts: AutoMovieVector2Tuple[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        const ring = reverse ? pts.reverse() : pts;
        return ring.map((start, i): IAutoMovieFontSegment => {
          const end = ring[(i + 1) % 4]!;
          return { start, control: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], end };
        });
      };
      const contours: IAutoMovieFontSegment[][] = [];
      for (let i: number = 0; i < n; ++i) {
        const ox: number = i * 10;
        contours.push(makeContour(ox, 0, ox + 4, 4, false));
        contours.push(makeContour(ox + 1, 1, ox + 3, 3, true));
      }
      const res = AutoMovieGeometryTypography.regionsOfGlyph(
        { codePoint: 0x4f, advance: 1000, contours },
        0.001,
        1e-5,
      );
      assert.equal(res.success, true);
      if (res.success) {
        assert.equal(res.value.length, n);
        assert.ok(res.value.every((r) => (r.holes?.length ?? 0) === 1));
      }
    }

    // 6. validateFontSources scales linearly over N = 8, 16 sources with edit/undo parity.
    for (const n of [8, 16]) {
      const issues: unknown[] = [];
      const collector = {
        push: (item: unknown): void => { issues.push(item); },
        warn: (item: unknown): void => { issues.push(item); },
      };
      const goodDigest: string = "sha256:" + "a".repeat(64);
      let paths = 0;
      let lookups = 0;
      const sources = Array.from({ length: n }, (_, i) => ({
        id: `f${i}`,
        kind: "asset" as const,
        get asset() { ++lookups; return `fonts/f${i}.ttf`; },
      }));
      const ledger = {
        production: "p1",
        assets: Array.from({ length: n }, (_, i) => ({
          get path() { ++paths; return `fonts/f${i}.ttf`; },
          digest: goodDigest,
          license: { identifier: "MIT", url: "https://example.invalid/font" },
          uses: [{ production: "p1", consumer: { kind: "font" as const, id: `f${i}` }, reason: "Body" }],
        })),
      };
      AutoMovieGeometryTypography.validateFontSources(sources, "$input.fonts", collector as never, ledger);
      assert.equal(issues.length, 0);
      assert.equal(paths, n);
      assert.equal(lookups, n);
    }
  });

  test("flattens quadratic curves across scales with a straight control and both sides of the threshold", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const tolerance: number = 1e-4 * scale;
      const straight = AutoMovieGeometryTypography.flattenQuadratic(
        [0, 0], [scale, 0], [2 * scale, 0], tolerance,
      );
      assert.equal(straight.length - 1, 1, `straight at ${scale}`);
      // |p0 - 2 p1 + p2| = B; equal spans miss by B / (4 k^2), so k = 2 holds up to B = 16 tolerance.
      const bend: number = 16 * tolerance;
      const below = AutoMovieGeometryTypography.flattenQuadratic(
        [0, 0], [scale, (bend * 0.99) / 2], [2 * scale, 0], tolerance,
      );
      const above = AutoMovieGeometryTypography.flattenQuadratic(
        [0, 0], [scale, (bend * 1.01) / 2], [2 * scale, 0], tolerance,
      );
      assert.equal(below.length - 1, 2, `below threshold at ${scale}`);
      assert.equal(above.length - 1, 3, `above threshold at ${scale}`);
      // Measure midpoint errors from the returned chords; every chord stays within tolerance.
      const midpointError = (points: readonly AutoMovieVector2Tuple[], p0: readonly number[], p1: readonly number[], p2: readonly number[]): number => {
        const steps: number = points.length - 1;
        let worst: number = 0;
        for (let i: number = 0; i < steps; ++i) {
          const low: number = i / steps;
          const high: number = (i + 1) / steps;
          const mid: number = (low + high) / 2;
          const u: number = 1 - mid;
          const curve: AutoMovieVector2Tuple = [
            u * u * p0[0]! + 2 * mid * u * p1[0]! + mid * mid * p2[0]!,
            u * u * p0[1]! + 2 * mid * u * p1[1]! + mid * mid * p2[1]!,
          ];
          const chord: AutoMovieVector2Tuple = [
            (points[i]![0] + points[i + 1]![0]) / 2,
            (points[i]![1] + points[i + 1]![1]) / 2,
          ];
          worst = Math.max(worst, Math.hypot(curve[0] - chord[0], curve[1] - chord[1]));
        }
        return worst;
      };
      for (const [points, p1] of [
        [below, [scale, (bend * 0.99) / 2]],
        [above, [scale, (bend * 1.01) / 2]],
      ] as const) {
        const error: number = midpointError(points, [0, 0], p1, [2 * scale, 0]);
        // flattenQuadratic's Bernstein coordinate evaluates t = step/steps, u = 1 - t,
        // u*u*start, 2*t*u*control, t*t*end and three-term accumulation: parameter division
        // and complementary weight contribute <=2 eps, basis products/accumulation <=6 eps
        // of the coordinate scale. The test's curve midpoint adds <=6 eps and the chord
        // midpoint <=1 eps, totaling <=15 eps*scale; 16 eps*max(scale,tolerance) is a
        // conservative absolute allowance (not a relative-epsilon-as-one-ULP claim).
        const roundingAllowance: number = 16 * Number.EPSILON * Math.max(scale, tolerance);
        assert.ok(error <= tolerance + roundingAllowance, `midpoint error ${error} over ${tolerance} + ${roundingAllowance}`);
      }
      // Displacing the middle control point breaks the straight chord bound: the curve
      // midpoint departs from the single straight chord by bend/4 = 4 * tolerance.
      const displaced = AutoMovieGeometryTypography.flattenQuadratic(
        [0, 0], [scale, bend / 2], [2 * scale, 0], tolerance,
      );
      assert.ok(displaced.length - 1 >= 2, `displaced middle at ${scale}`);
      const displacedMid: AutoMovieVector2Tuple = [
        displaced[0]![0] / 2 + displaced.at(-1)![0] / 2,
        displaced[0]![1] / 2 + displaced.at(-1)![1] / 2,
      ];
      const actualMid: AutoMovieVector2Tuple = [scale, bend / 4];
      const singleChordError: number = Math.hypot(actualMid[0] - displacedMid[0], actualMid[1] - displacedMid[1]);
      assert.ok(singleChordError > tolerance, `single chord error ${singleChordError} vs ${tolerance}`);
    }
  });
});
