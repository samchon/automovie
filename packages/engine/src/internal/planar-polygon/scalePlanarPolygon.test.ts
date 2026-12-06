import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scalePlanarPolygon } from "./scalePlanarPolygon";

describe("scalePlanarPolygon", () => {
  test("moves each vertex to about + factor (vertex - about) in order", () => {
    assert.deepEqual(scalePlanarPolygon([{ x: 1, y: 1 }, { x: 3, y: 2 }], { x: 1, y: 1 }, 2), [
      { x: 1, y: 1 },
      { x: 5, y: 3 },
    ]);
  });

  test("collapses to the fixed point at factor zero", () => {
    assert.deepEqual(scalePlanarPolygon([{ x: 4, y: -2 }, { x: 0, y: 7 }], { x: 1, y: 2 }, 0), [
      { x: 1, y: 2 },
      { x: 1, y: 2 },
    ]);
  });
});
