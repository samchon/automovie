import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { polygonIsSimple } from "./polygonIsSimple";

const SQUARE: IAutoMovieVector2[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

void test("accepts a simple polygon and refuses a bow tie", (): void => {
  assert.equal(polygonIsSimple(SQUARE), true);
  assert.equal(
    polygonIsSimple([{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }]),
    false,
  );
});

void test("finds one crossing among the sides of a comb, wherever the ring begins", (): void => {
  const comb: IAutoMovieVector2[] = Array.from({ length: 40 }, (_, i): IAutoMovieVector2[] => [
    { x: 2 * i, y: 0 }, { x: 2 * i + 1, y: 5 },
  ]).flat();
  const ring: IAutoMovieVector2[] = [...comb, { x: 80, y: -1 }, { x: 0, y: -1 }];
  const crossed: IAutoMovieVector2[] = ring.map((p, i) => (i === 41 ? { x: 44.5, y: 5 } : p));
  for (const start of [0, 17, 60]) {
    assert.equal(polygonIsSimple([...ring.slice(start), ...ring.slice(0, start)]), true);
    assert.equal(polygonIsSimple([...crossed.slice(start), ...crossed.slice(0, start)]), false);
  }
});

void test("refuses a vertex touching a non-adjacent edge", (): void => {
  assert.equal(
    polygonIsSimple([
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 },
    ]),
    false,
  );
});
