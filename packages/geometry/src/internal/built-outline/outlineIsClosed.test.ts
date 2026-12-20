import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";

import { outlineIsClosed } from "./outlineIsClosed";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

void test("admits an outline with enough distinct consecutive corners", (): void => {
  const out: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  assert.equal(outlineIsClosed(SQUARE, 3, "p", "outline", out), true);
  assert.deepEqual(out.items, []);
});

void test("refuses too few points before checking edges", (): void => {
  const out: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  assert.equal(outlineIsClosed(SQUARE.slice(0, 2), 3, "p", "outline", out), false);
  assert.deepEqual(
    out.items.map(({ path, expected, value }) => [path, expected, value]),
    [["p", "outline needs at least 3 points, but had 2", 2]],
  );
});

void test("refuses a repeated corner, including across the closing edge", (): void => {
  const out: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  assert.equal(outlineIsClosed([...SQUARE, { x: 0, y: 0 }], 3, "p", "floor", out), false);
  assert.deepEqual(
    out.items.map(({ expected }): string => expected),
    ["floor must not repeat a point at consecutive corners"],
  );
});
