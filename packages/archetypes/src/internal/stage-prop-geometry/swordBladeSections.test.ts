import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { swordBladeSections } from "./swordBladeSections";

const SHAPE: AutoMovieArchetypeSword.IShape = AutoMovieArchetypeSword.SHAPES.longsword;

/** Half the thickness at each corner of a section, from the edge round to the edge. */
const halves = (shape: AutoMovieArchetypeSword.IShape): number[][] =>
  (swordBladeSections(shape) as readonly (readonly { x: number }[])[]).map((section) =>
    section.map(({ x }) => x),
  );

test("hollows both flats by a fuller that keeps its depth, then runs out", (): void => {
  const plain: number[][] = halves(SHAPE);
  const cut: number[][] = halves({
    ...SHAPE,
    fuller: { place: 0, width: 0.4, depth: 0.5, full: 0.4, ends: 0.7 },
  });
  // The shoulder, the two places where the fuller changes, the point's foot, its half and its end.
  assert.equal(cut.length, plain.length + 2);
  const [shoulder, full, ends, foot] = cut as [number[], number[], number[], number[]];
  const ridge: number = 0.5 * SHAPE.thickness;
  assert.equal(shoulder.length, 10);
  assert.ok(Math.abs(shoulder[2]! - 0.5 * ridge) <= 1e-12);
  assert.ok(Math.abs(shoulder[7]! + 0.5 * ridge) <= 1e-12);
  // Its rims lie on the plain flat, thicker than its bottom.
  const edge: number = 0.5 * SHAPE.edgeThickness;
  assert.ok(Math.abs(shoulder[1]! - (edge + 0.6 * (ridge - edge))) <= 1e-12);
  assert.ok(full[2]! < full[1]! && full[2]! < full[3]!);
  assert.ok(ends[2]! > ends[1]! && ends[2]! > ends[3]!);
  assert.ok(Math.abs(foot[2]! - plain[1]![1]!) <= 1e-12);
  assert.ok(cut.every((section) => section.length === shoulder.length));
});

test("keeps the ridge beside a fuller that lies off it", (): void => {
  const [shoulder] = halves({
    ...SHAPE,
    ridge: -0.3,
    fuller: { place: 0.1, width: 0.2, depth: 0.5, full: 0.5, ends: 1 },
  }) as [number[]];
  assert.equal(shoulder.length, 12);
  assert.ok(Math.abs(shoulder[4]! - 0.5 * SHAPE.thickness) <= 1e-12);
});
