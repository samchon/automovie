import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { polygonsOverlap } from "./polygonsOverlap";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

function shifted(dx: number, dy: number): IAutoMoviePlanarPoint[] {
  return SQUARE.map((p: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => ({ x: p.x + dx, y: p.y + dy }));
}

void test("detects crossing edges, touching edges and containment", (): void => {
  assert.equal(polygonsOverlap(SQUARE, shifted(1, 1)), true);
  assert.equal(polygonsOverlap(SQUARE, shifted(2, 0)), true);
  const inner: IAutoMoviePlanarPoint[] = [
    { x: 0.5, y: 0.5 }, { x: 1.5, y: 0.5 }, { x: 1.5, y: 1.5 }, { x: 0.5, y: 1.5 },
  ];
  assert.equal(polygonsOverlap(SQUARE, inner), true);
  assert.equal(polygonsOverlap(inner, SQUARE), true);
});

void test("separates disjoint polygons", (): void => {
  assert.equal(polygonsOverlap(SQUARE, shifted(3, 0)), false);
});
