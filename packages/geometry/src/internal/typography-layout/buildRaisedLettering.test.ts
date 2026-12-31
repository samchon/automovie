import type { IAutoMovieFont, IAutoMovieFontSegment, IAutoMovieMesh } from "@automovie/interface";
import { nclose, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { syntheticFont } from "../test/engine/syntheticFont";
import { buildRaisedLettering } from "./buildRaisedLettering";
import { buildTextGeometry } from "./buildTextGeometry";

const TOLERANCE: number = 0.001;
const DEPTH: number = 0.01;

/** The synthetic font, telling each read of an outline. */
function watchedFont(onContours: () => void): IAutoMovieFont {
  const font: IAutoMovieFont = syntheticFont();
  return {
    ...font,
    glyphs: font.glyphs.map((glyph) => ({
      ...glyph,
      get contours(): IAutoMovieFontSegment[][] { onContours(); return glyph.contours; },
    })),
  };
}

/** Letters raised one by one, moved to their places and joined by hand. */
function joinSingles(
  singles: readonly (readonly [mesh: IAutoMovieMesh, x: number])[],
): { positions: number[]; normals: number[]; indices: number[] } {
  const joined: { positions: number[]; normals: number[]; indices: number[] } =
    { positions: [], normals: [], indices: [] };
  for (const [mesh, x] of singles) {
    const base: number = joined.positions.length / 3;
    joined.positions.push(...Array.from(mesh.positions, (value, at) => at % 3 === 0 ? value + x : value));
    joined.normals.push(...Array.from(mesh.normals!));
    joined.indices.push(...Array.from(mesh.indices!, (index) => base + index));
  }
  return joined;
}

function assertJoined(actual: IAutoMovieMesh, singles: readonly (readonly [IAutoMovieMesh, number])[]): void {
  const expected = joinSingles(singles);
  assert.equal(actual.positions.length, expected.positions.length);
  expected.positions.forEach((value, at) =>
    // Two sums place a corner here and one there, all below 4 m.
    assert.ok(nclose(actual.positions[at]!, value, ulps(4, 3)), `${at}: ${actual.positions[at]} and ${value}`));
  assert.deepEqual(actual.normals, expected.normals);
  assert.deepEqual(actual.indices, expected.indices);
}

describe("buildRaisedLettering", (): void => {
  const raise = (font: IAutoMovieFont, text: string, box = { width: 9, height: 1 }, depth: number = DEPTH) =>
    buildRaisedLettering({ font, text, size: 1, box, tolerance: TOLERANCE, depth });
  const letter = (text: string, box?: { width: number; height: number }): IAutoMovieMesh => raise(syntheticFont(), text, box).value!;

  test("a text is its letters raised alone and set by advance and kerning", (): void => {
    const text = raise(syntheticFont(), "LO+LO");
    assert.ok(text.success);
    // L advances 0.6, O 0.7 and + 0.6, and L-O kerns by -0.05.
    assertJoined(text.value, [
      [letter("L"), 0], [letter("O"), 0.55], [letter("+"), 1.25], [letter("L"), 1.85], [letter("O"), 2.4],
    ]);
  });

  test("each distinct letter is formed once, where raising each occurrence forms every one", (): void => {
    let reads: number = 0;
    const font: IAutoMovieFont = watchedFont(() => { ++reads; });
    for (const text of ["LO+LO", "LO+LOLO+LO"]) {
      reads = 0;
      assert.ok(raise(font, text).success);
      assert.ok(reads > 0 && reads <= 3, `${reads} reads for 3 distinct letters`);
      reads = 0;
      assert.ok(buildTextGeometry({ font, text, size: 1, box: { width: 9, height: 1 }, tolerance: TOLERANCE }).success);
      assert.ok(reads > 0 && reads <= 3, `${reads} reads for 3 distinct letters`);
      reads = 0;
      for (const character of text) raise(font, character);
      assert.equal(reads, text.length);
    }
  });

  test("findings follow the layout and then the letters, each once, and the other letters stay", (): void => {
    const font: IAutoMovieFont = syntheticFont();
    const far: number = 1e18;
    font.glyphs.push({
      codePoint: 0x51,
      advance: 700,
      contours: [[
        { start: [0, 0], control: [far / 2, 0], end: [far, 0] },
        { start: [far, 0], control: [far / 2, 50], end: [0, 100] },
        { start: [0, 100], control: [0, 50], end: [0, 0] },
      ]],
    });
    const box = { width: 1, height: 0.9 };
    const raised = raise(font, "LQZQO", box);
    const flat = buildTextGeometry({ font, text: "LQZQO", size: 1, box, tolerance: TOLERANCE });
    for (const { success, errors } of [
      { success: raised.success, errors: raised.success ? [] : raised.errors },
      { success: flat.success, errors: flat.success ? [] : flat.errors },
    ]) {
      assert.equal(success, false);
      assert.deepEqual(errors.map(({ path }) => path),
        ["$input.text", "$input.text", "$input.text", "$input.font.glyphs[6].contours"]);
      [/wider than the/u, /U\+005A/u, /overflow/u, /consumes the chord tolerance/u].forEach((cause, at) =>
        assert.match(errors[at]!.reason, cause));
    }
    // Both Q keep their advance of 0.7 and Z has none.
    assertJoined(raised.value!, [[letter("L", box), 0], [letter("O", box), 2]]);
    const alone = (text: string) =>
      buildTextGeometry({ font: syntheticFont(), text, size: 1, box, tolerance: TOLERANCE }).value!;
    const [l, o] = [alone("L"), alone("O")];
    assert.equal(flat.value!.positions.length, l.positions.length + o.positions.length);
    assert.deepEqual(flat.value!.indices, [...l.indices, ...o.indices.map((index) => l.positions.length / 3 + index)]);
  });

  test("a depth whose half rounds to zero still parts the two caps", (): void => {
    const thin = raise(syntheticFont(), "O", undefined, Number.MIN_VALUE);
    assert.ok(thin.success);
    const thick: IAutoMovieMesh = letter("O");
    assert.deepEqual(thin.value.positions, Array.from(thick.positions, (value, at) =>
      at % 3 === 2 && value > 0 ? Number.MIN_VALUE : value));
    assert.ok(thin.value.positions.includes(Number.MIN_VALUE));
    assert.deepEqual(thin.value.normals, thick.normals);
    assert.deepEqual(thin.value.indices, thick.indices);
  });
});
