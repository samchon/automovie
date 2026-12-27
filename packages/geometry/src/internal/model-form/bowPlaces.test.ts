import type { IAutoMovieModelOutlinePoint, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { bowPlaces } from "./bowPlaces";
import { outlinePoints } from "./outlinePoints";
import { pathPoints } from "./pathPoints";
import { scaleOutline } from "./scaleOutline";

const near = (a: number, b: number, tolerance: number = 1e-12): void =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} against ${b}`);

/** Degrees between the directions of two edges. */
const turnOf = (a: IAutoMovieVector2, b: IAutoMovieVector2, c: IAutoMovieVector2): number => {
  const [ux, uy, vx, vy] = [b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y];
  return Math.abs(atan2Binary64(ux * vy - uy * vx, ux * vx + uy * vy)) * 180 / Math.PI;
};

test("a pole that falls away by the square of the distance is one bow with a quarter of the fall", () => {
  const places = bowPlaces({ x: 1, y: 0 }, { x: 5, y: -2 }, { bow: { x: 0, y: 0.5 } });
  for (const { x, y, share } of places) {
    near(x, 1 + 4 * share);
    near(y, -2 * share * share);
  }
});

test("a bow has the fewest edges that keep within a millimetre, and more where it turns sharply", () => {
  // Over four metres a sag of 90 mm turns by 10 degrees, so its depth decides: nine edges miss by 90 / 81 mm.
  assert.equal(bowPlaces({ x: 0, y: 0 }, { x: 4, y: 0 }, { bow: { x: 0, y: -0.09 } }).length, 9);
  // A fold as deep as it is wide turns by 152 degrees in all.
  const ends = [{ x: 0, y: 0 }, { x: 0.01, y: 0 }] as const;
  const way = [ends[0], ...bowPlaces(...ends, { bow: { x: 0, y: -0.01 } }), ends[1]];
  const turns = way.slice(2).map((c, i) => turnOf(way[i]!, way[i + 1]!, c));
  assert.ok(Math.max(...turns) <= 20 + 1e-9 && Math.max(...turns) > 18, String(Math.max(...turns)));
  assert.equal(bowPlaces(...ends, { bow: { x: 0, y: -0.01 }, segments: 3 }).length, 2);
});

test("an outline bows from the last corner before to the first corner after, also across its close", () => {
  const outline: IAutoMovieModelOutlinePoint[] = [
    { x: -1, y: 0 },
    { bow: { x: 0, y: -0.5 }, segments: 2 },
    { center: { x: 2, y: 0 }, radii: { x: 1, y: 1 }, from: 180, to: 0, segments: 2 },
    { bow: { x: 0, y: 1 }, segments: 2 },
  ];
  const points = outlinePoints(outline);
  assert.equal(points.length, 6);
  near(points[1]!.x, 0);
  near(points[1]!.y, -0.5);
  near(points[5]!.x, 1);
  near(points[5]!.y, 1);
  outlinePoints(scaleOutline(outline, { x: 2, y: 3 })).forEach(({ x, y }, i) => {
    near(x, 2 * points[i]!.x);
    near(y, 3 * points[i]!.y);
  });
});

test("a path sags in X and Y while its Z changes evenly", () => {
  const points = pathPoints({ points: [
    { x: 0, y: 1, z: 0 }, { bow: { x: 0, y: -0.4 }, segments: 4 }, { x: 2, y: 1, z: 1 },
  ] });
  assert.deepEqual(points.map(({ z }) => z), [0, 0.25, 0.5, 0.75, 1]);
  near(points[2]!.y, 0.6);
  near(points[1]!.y, 0.7);
});

test("a bow without two points apart is refused", () => {
  const bow = { bow: { x: 0, y: 1 } };
  assert.throws(() => pathPoints({ points: [{ x: 0, y: 0, z: 0 }, bow] }), /point after it/);
  assert.throws(() => outlinePoints([{ x: 0, y: 0 }, bow, bow]), /point after it/);
  assert.throws(() => bowPlaces({ x: 1, y: 1 }, { x: 1, y: 1 }, bow), /lie apart/);
  assert.throws(() => bowPlaces({ x: 0, y: 0 }, { x: 0, y: 1 }, bow), /run back along itself/);
});
