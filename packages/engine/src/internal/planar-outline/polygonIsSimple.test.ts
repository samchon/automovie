import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { polygonIsSimple } from "./polygonIsSimple";

const SQUARE: IAutoMoviePlanarPoint[] = [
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

void test("refuses a vertex touching a non-adjacent edge", (): void => {
  assert.equal(
    polygonIsSimple([
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 },
    ]),
    false,
  );
});
