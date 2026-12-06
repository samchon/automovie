import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shrinkPlanarPolygon } from "./shrinkPlanarPolygon";

describe("shrinkPlanarPolygon", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];

  test("moves every edge in by the distance", () => {
    assert.deepEqual(shrinkPlanarPolygon(square, 0.5), [
      { x: -0.5, y: 0.5 },
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: -0.5 },
      { x: -0.5, y: -0.5 },
    ]);
  });

  test("collapses an emptied polygon to its centroid", () => {
    assert.deepEqual(shrinkPlanarPolygon(square, 1.5), [{ x: 0, y: 0 }]);
  });

  test("shortens a segment at both ends, down to its middle", () => {
    assert.deepEqual(shrinkPlanarPolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }], 0.25), [
      { x: 0.25, y: 0 },
      { x: 0.75, y: 0 },
    ]);
    assert.deepEqual(shrinkPlanarPolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }], 0.6), [{ x: 0.5, y: 0 }]);
  });

  test("copies a point, and any polygon for a distance within 1e-10 of zero", () => {
    const point = [{ x: 2, y: 3 }];
    const copy = shrinkPlanarPolygon(point, 1);
    assert.deepEqual(copy, point);
    assert.notEqual(copy[0], point[0]);
    assert.deepEqual(shrinkPlanarPolygon(square, 1e-11), square);
  });
});
