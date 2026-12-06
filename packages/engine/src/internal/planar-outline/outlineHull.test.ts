import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { outlineHull } from "./outlineHull";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
];

void test("returns the outline itself when no edge bulges", (): void => {
  assert.deepEqual(outlineHull({ outline: SQUARE }), SQUARE);
  assert.deepEqual(outlineHull({ outline: SQUARE, bulges: [0, 0, 0, 0] }), SQUARE);
});

void test("pushes an outward bulge's chord out by its sagitta", (): void => {
  // The counter-clockwise square's bottom edge with bulge -1 is a half circle
  // below the edge: sagitta = chord / 2 = 1, to the right of +x, so y - 1.
  const hull: IAutoMoviePlanarPoint[] = outlineHull({
    outline: SQUARE,
    bulges: [-1, 0, 0, 0],
  });
  assert.deepEqual(hull.slice(0, 3), [
    { x: 0, y: 0 }, { x: 0, y: -1 }, { x: 2, y: -1 },
  ]);
  assert.equal(hull.length, 6);
});

void test("adds nothing for an inward bulge, which stays inside the chord hull", (): void => {
  assert.deepEqual(outlineHull({ outline: SQUARE, bulges: [0.5, 0, 0, 0] }), SQUARE);
});
