import type { AutoMovieVector2Tuple, IAutoMovieTessellation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { syntheticFont } from "../test/engine/syntheticFont";
import { buildTextGeometry } from "./buildTextGeometry";

type ISide = readonly [from: AutoMovieVector2Tuple, to: AutoMovieVector2Tuple];

/** Samples per arc. The largest bend of the font, 0.47 m, then leaves a chord error below 3e-5 m. */
const SAMPLES: number = 64;
const SAMPLING: number = 3e-5;

/** The outlines of a letter at 1 m per em in a box 1 m high, each arc sampled by its own polynomial. */
function sampleOutline(codePoint: number): ISide[] {
  return syntheticFont().glyphs.find((glyph) => glyph.codePoint === codePoint)!.contours.flatMap((contour) =>
    contour.flatMap(({ start, control, end }): ISide[] => {
      const at = (step: number): AutoMovieVector2Tuple => {
        const t: number = step / SAMPLES;
        const [x, y]: number[] = [0, 1].map((k) =>
          ((1 - t) ** 2 * start[k]! + 2 * t * (1 - t) * control[k]! + t ** 2 * end[k]!) / 1000);
        // The first baseline lies one ascender of 0.8 m below the top.
        return [x!, y! + 0.2];
      };
      return Array.from({ length: SAMPLES }, (_, step): ISide => [at(step), at(step + 1)]);
    }));
}

function distanceTo(sides: readonly ISide[], [x, y]: AutoMovieVector2Tuple): number {
  let nearest: number = Infinity;
  for (const [a, b] of sides) {
    const dx: number = b[0] - a[0];
    const dy: number = b[1] - a[1];
    const t: number = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    nearest = Math.min(nearest, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
  }
  return nearest;
}

function windingOf(sides: readonly ISide[], [x, y]: AutoMovieVector2Tuple): number {
  let winding: number = 0;
  for (const [a, b] of sides) {
    if (a[1] > y === b[1] > y) continue;
    if (a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]) > x) winding += b[1] > a[1] ? 1 : -1;
  }
  return winding;
}

/** Counter-clockwise corners of each triangle. */
function trianglesOf({ positions, indices }: IAutoMovieTessellation): AutoMovieVector2Tuple[][] {
  return Array.from({ length: indices.length / 3 }, (_, at) => [0, 1, 2].map((k): AutoMovieVector2Tuple => {
    const corner: number = 3 * indices[3 * at + k]!;
    return [positions[corner]!, positions[corner + 1]!];
  }));
}

/** The sides that no second triangle runs the other way. */
function boundaryOf(triangles: readonly AutoMovieVector2Tuple[][]): ISide[] {
  const sides = new Map<string, ISide>();
  for (const corners of triangles)
    corners.forEach((from, k) => {
      const to: AutoMovieVector2Tuple = corners[(k + 1) % 3]!;
      if (!sides.delete(`${to} ${from}`)) sides.set(`${from} ${to}`, [from, to]);
    });
  return [...sides.values()];
}

describe("buildTextGeometry", (): void => {
  // A coarse tolerance makes the chord error measurable.
  const tolerance: number = 0.004;
  test.each(["O", "+", "\u00D6"])("%s covers the places its outlines wind around once and no other", (letter) => {
    const built = buildTextGeometry({
      font: syntheticFont(), text: letter, size: 1, box: { width: 1, height: 1 }, tolerance,
    });
    assert.ok(built.success);
    const outline: ISide[] = sampleOutline(letter.codePointAt(0)!);
    const triangles: AutoMovieVector2Tuple[][] = trianglesOf(built.value);
    let inside: number = 0;
    let outside: number = 0;
    for (let i: number = 0; i < 28; ++i)
      for (let j: number = 0; j < 36; ++j) {
        // Irrational steps of about 0.03 m keep the places off every side between two corners.
        const place: AutoMovieVector2Tuple = [-0.04 + Math.sqrt(2) / 47 * i, 0.13 + Math.sqrt(3) / 59 * j];
        // Nearer to the outline either answer is within the tolerance.
        if (distanceTo(outline, place) <= tolerance + SAMPLING) continue;
        const covering: number = triangles.filter((corners) => corners.every((a, k) => {
          const b: AutoMovieVector2Tuple = corners[(k + 1) % 3]!;
          return (b[0] - a[0]) * (place[1] - a[1]) - (b[1] - a[1]) * (place[0] - a[0]) > 0;
        })).length;
        const inked: boolean = windingOf(outline, place) !== 0;
        assert.equal(covering, inked ? 1 : 0, `${place}`);
        if (inked) ++inside;
        else ++outside;
      }
    assert.ok(inside > 0 && outside > 0);
  });

  test.each(["O", "\u00D6"])("the boundary of %s stays within the tolerance of its arcs in both directions", (letter) => {
    const built = buildTextGeometry({
      font: syntheticFont(), text: letter, size: 1, box: { width: 1, height: 1 }, tolerance,
    });
    assert.ok(built.success);
    const outline: ISide[] = sampleOutline(letter.codePointAt(0)!);
    const boundary: ISide[] = boundaryOf(trianglesOf(built.value));
    // The samples lie on the arcs, so only the rounding of a few sums adds to the tolerance.
    const worst: number = Math.max(...outline.map(([from]) => distanceTo(boundary, from)));
    assert.ok(worst > tolerance / 4 && worst <= tolerance + 1e-15, `${worst}`);
    for (const [a, b] of boundary)
      for (const t of [0, 0.25, 0.5, 0.75])
        assert.ok(distanceTo(outline, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) <= tolerance + SAMPLING);
  });
});
