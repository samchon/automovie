import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planarSide } from "./planarSide";

void test("names the left side positive and the right side negative", (): void => {
  const from: IAutoMoviePlanarPoint = { x: 0, y: 0 };
  const to: IAutoMoviePlanarPoint = { x: 1, y: 0 };
  assert.equal(planarSide(from, to, { x: 0.5, y: 1 }), 1);
  assert.equal(planarSide(from, to, { x: 0.5, y: -1 }), -1);
  assert.equal(planarSide(from, to, { x: 7, y: 0 }), 0);
});

void test("treats a cross product within the scaled epsilon as collinear", (): void => {
  // The epsilon is 1e-12 times the larger of 1 and the Manhattan spans.
  const from: IAutoMoviePlanarPoint = { x: 0, y: 0 };
  const to: IAutoMoviePlanarPoint = { x: 1000, y: 0 };
  assert.equal(planarSide(from, to, { x: 500, y: 5e-13 }), 0);
  assert.equal(planarSide(from, to, { x: 500, y: 1e-8 }), 1);
});
