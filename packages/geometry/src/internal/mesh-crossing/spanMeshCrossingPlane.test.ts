import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISpatialQueryPlane } from "../mesh-query-hierarchy/ISpatialQueryPlane";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";
import { placedCoordinateRounding } from "./placedCoordinateRounding";
import { spanMeshCrossingPlane } from "./spanMeshCrossingPlane";

function triangle(...corners: number[][]): IMeshCrossingTriangle {
  const low: number[] = [0, 1, 2].map((a) => Math.min(...corners.map((c) => c[a]!)));
  const high: number[] = [0, 1, 2].map((a) => Math.max(...corners.map((c) => c[a]!)));
  return { ordinal: 0, corners, low, high, centre: low.map((l, a) => (l + high[a]!) / 2) };
}

describe("spanMeshCrossingPlane", () => {
  test("spans the unit normal through a corner and allows what rounding moves a corner", () => {
    const rounding: number = placedCoordinateRounding(3);
    const plane: ISpatialQueryPlane = spanMeshCrossingPlane(
      triangle([0, 0, 3], [2, 0, 3], [0, 2, 3]),
      rounding,
    )!;
    assert.deepEqual(plane.normal, [0, 0, 1]);
    assert.equal(plane.point[2], 3);
    assert.ok(plane.slack >= 2 * Math.sqrt(3) * rounding && plane.slack < 1e-13);
  });

  test("allows a sliver more than a round triangle, for its normal is less certain", () => {
    const round: ISpatialQueryPlane = spanMeshCrossingPlane(triangle([0, 0, 0], [1, 0, 0], [0, 1, 0]), 1e-15)!;
    const sliver: ISpatialQueryPlane = spanMeshCrossingPlane(triangle([0, 0, 0], [1, 0, 0], [0, 1e-9, 0]), 1e-15)!;
    assert.ok(sliver.slack > round.slack);
  });

  test("spans nothing for a triangle without a normal", () => {
    assert.equal(spanMeshCrossingPlane(triangle([0, 0, 0], [1, 1, 1], [2, 2, 2]), 1e-15), undefined);
  });
});
