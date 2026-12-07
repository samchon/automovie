import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { AutoMovieVector2Tuple, IAutoMovieFont, IAutoMovieFontGlyph, IAutoMovieFontSegment, IAutoMovieLayoutText, IAutoMovieMesh, IAutoMovieTessellation } from "@automovie/interface";
import { describe, test } from "vitest";
import { syntheticFont } from "../internal/test/engine/syntheticFont";
import { AutoMovieEngineTypography } from "./AutoMovieEngineTypography";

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

describe("AutoMovieEngineTypography", (): void => {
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
   * 3. The `+`, two crossing bars, is refused naming U+002B.
   * 4. Every triangle of "LO" faces `+z` with positive area, and every normal is
   *    `+z`.
   * 5. The same inputs give identical buffers on two runs.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Runs the public flattening and text geometry and measures chord deviation and triangle area; it catches too few steps, a missing hole, a hole drawn as ink, flipped triangles and nondeterministic buffers.
   * @evidence contracts/development/testing.md#independent-expectations The step count and bound follow from the quadratic's constant second derivative, per #4098; the flattened-ring area is a shoelace sum independent of the triangulator, and the exact O area is the closed form of its arcs, 0.35 − 0.10 m².
   * @evidence contracts/development/common.md#meaningful-documentation A quadratic curve sets flattening density, and the O hole subtracts area. Triangle orientation and front normals agree, crossings refuse and repeated geometry keeps the same buffers.
   */
  test("glyph outlines flatten within their chord tolerance and triangulate to exactly their ink", (): void => {
    // 1. Flattening bound.
    const p0: AutoMovieVector2Tuple = [0, 0];
    const p1: AutoMovieVector2Tuple = [0.1, 0.015];
    const p2: AutoMovieVector2Tuple = [0.2, 0];
    const tolerance: number = 0.00005;
    const chords: AutoMovieVector2Tuple[] =
      AutoMovieEngineTypography.flattenQuadratic(p0, p1, p2, tolerance);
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
      return AutoMovieEngineTypography.buildTextGeometry({
        font,
        text,
        size: 1,
        box: { width: 2, height: 1 },
      });
    }
    const o: IAutoMovieTessellation = build("O");
    const glyph: IAutoMovieFontGlyph = font.glyphs.find(
      (g: IAutoMovieFontGlyph): boolean => g.codePoint === 0x4f,
    )!;
    const rings: number[] = glyph.contours.map(
      (contour: IAutoMovieFontSegment[]): number => {
        const ring: AutoMovieVector2Tuple[] = contour.flatMap(
          (s: IAutoMovieFontSegment): AutoMovieVector2Tuple[] =>
            AutoMovieEngineTypography.flattenQuadratic(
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
    assert.ok(throwsError((): unknown => build("+"), ["U+002B", "touch or cross"]), "crossing contours are refused by code point");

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
   * 3. A zero depth is refused.
   * 4. The same inputs give identical buffers on two runs.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Builds the lettering through the public engine function and measures its divergence-theorem volume and z range; it catches an open or inward mesh, a wrong depth, a letter not lifted onto the face and nondeterministic buffers.
   * @evidence contracts/development/testing.md#independent-expectations The L's area is 100 000 font units² from its written corners, so the prism volume is that area times the depth, per #4098's acceptance.
   * @evidence contracts/development/common.md#meaningful-documentation The extruded glyph's area and depth determine its checked volume and Z bounds. Zero depth refuses, and repeated extrusion keeps the same buffers.
   */
  test("raised lettering is a closed solid per letter whose volume is its ink area times its depth, rising from the face", (): void => {
    const font: IAutoMovieFont = syntheticFont();
    function raise(depth: number): IAutoMovieMesh {
      return AutoMovieEngineTypography.buildRaisedLettering({
        font,
        text: "L",
        size: 1,
        box: { width: 1, height: 1 },
        depth,
      });
    }
    const mesh: IAutoMovieMesh = raise(0.01);

    // 1. Volume by the divergence theorem.
    let volume: number = 0;
    const p: number[] = mesh.positions;
    const indices: number[] = mesh.indices!;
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
    assert.ok(nclose(volume, 0.001, 1e-12), "volume is area times depth");

    // 2. Rises from the face.
    const zs: number[] = p.filter((_: number, i: number): boolean => i % 3 === 2);
    assert.ok(nclose(Math.min(...zs), 0, 1e-15) && nclose(Math.max(...zs), 0.01, 1e-15), "z spans 0 to the depth");

    // 3. Depth refusal.
    assert.ok(throwsError((): unknown => raise(0), "depth"), "zero depth refuses");

    // 4. Determinism.
    const again: IAutoMovieMesh = raise(0.01);
    assert.ok(again.positions.length === p.length &&
        again.positions.every((v: number, i: number): boolean =>
          Object.is(v, p[i]),
        ) &&
        again.indices!.every((v: number, i: number): boolean =>
          Object.is(v, indices[i]),
        ), "identical buffers");
  });

  /**
   * Text layout advances glyphs by advance plus kerning, wraps at spaces, stacks
   * lines from one ascender below the box top, and refuses what it cannot set.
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
   * 3. A 0.12 m box refuses "LO" as a word wider than the box; 0.13 m admits it.
   * 4. A code point the font does not map is refused, naming `U+005A`.
   * 5. "L L" (0.145 m) in a 0.1 m box wraps at its space into two lines whose
   *    baselines are 0.1 m apart; a 0.2 m box holds them exactly and a 0.19 m box
   *    refuses them as overflowing its height.
   * 6. `\n` breaks a line, and a line height of 1.5 spaces the baselines 0.15 m
   *    apart.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Runs the public layout and asserts glyph positions, line widths, baselines and refusals; it catches a dropped kerning pair, a baseline at the box top, a wrap at the wrong place and a substituted glyph.
   * @evidence contracts/development/testing.md#independent-expectations Every expected length is computed by hand from the font's written metrics and #4098's layout rules, as the scenarios show.
   * @evidence contracts/development/common.md#meaningful-documentation Kerning and alignment place glyphs at hand-derived offsets. An overwide word, a missing glyph, a wrapped space and an explicit line break exercise the layout decisions.
   */
  test("text layout advances glyphs by advance plus kerning, wraps at spaces, stacks lines from one ascender below the box top, and refuses what it cannot set", (): void => {
    const font: IAutoMovieFont = syntheticFont();
    function lay(
      text: string,
      width: number,
      height: number,
      extra: Partial<IAutoMovieLayoutText.IProps> = {},
    ): IAutoMovieLayoutText.IResult {
      return AutoMovieEngineTypography.layoutText({
        font,
        text,
        size: 0.1,
        box: { width, height },
        ...extra,
      });
    }

    // 1. Width, kerning and the first baseline.
    const lo: IAutoMovieLayoutText.IResult = lay("LO", 0.13, 0.2);
    assert.ok(nclose(lo.lines[0]!.width, 0.125, 1e-12), "LO is 0.125 m wide");
    assert.ok(nclose(lo.glyphs[0]!.x, 0, 1e-12) && nclose(lo.glyphs[1]!.x, 0.055, 1e-12), "O starts after L's kerned advance");
    assert.ok(nclose(lo.lines[0]!.baseline, 0.12, 1e-12) &&
        nclose(lo.glyphs[1]!.y, 0.12, 1e-12), "first baseline one ascender below the top");

    // 2. Alignment.
    assert.ok(nclose(lay("LO", 0.13, 0.2, { align: "end" }).glyphs[0]!.x, 0.005, 1e-12), "end alignment");
    assert.ok(nclose(
        lay("LO", 0.13, 0.2, { align: "center" }).glyphs[0]!.x,
        0.0025,
        1e-12,
      ), "centre alignment");

    // 3. A word wider than the box.
    assert.ok(throwsError((): unknown => lay("LO", 0.12, 0.2), "wider than the"), "a 0.12 m box refuses LO");

    // 4. An unmapped code point.
    assert.ok(throwsError((): unknown => lay("LZ", 1, 1), "U+005A"), "an unmapped code point is named");

    // 5. Wrapping and the height limit.
    const wrapped: IAutoMovieLayoutText.IResult = lay("L L", 0.1, 0.2);
    assert.deepEqual(wrapped.glyphs.map((g: IAutoMovieLayoutText.IGlyph): [number, number] => [
        g.codePoint,
        g.line,
      ]), [
        [0x4c, 0],
        [0x4c, 1],
      ], "wraps at the space");
    assert.ok(nclose(wrapped.lines[0]!.baseline - wrapped.lines[1]!.baseline, 0.1, 1e-12), "baselines one line apart");
    assert.ok(throwsError((): unknown => lay("L L", 0.1, 0.19), "overflow"), "a 0.19 m box overflows");

    // 6. Line breaks and line height.
    const spaced: IAutoMovieLayoutText.IResult = lay("L\nO", 1, 1, {
      lineHeight: 1.5,
    });
    assert.deepEqual(spaced.lines.length, 2, "newline breaks");
    assert.ok(nclose(spaced.lines[0]!.baseline - spaced.lines[1]!.baseline, 0.15, 1e-12), "line height 1.5");
  });
});
