import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISpatialQueryPlane } from "../mesh-query-hierarchy/ISpatialQueryPlane";
import { COPLANAR_DISTANCE } from "./COPLANAR_DISTANCE";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";
import { spanMeshCrossingPlane } from "./spanMeshCrossingPlane";

function triangle(...corners: number[][]): IMeshCrossingTriangle {
  const low: number[] = [0, 1, 2].map((a) => Math.min(...corners.map((c) => c[a]!)));
  const high: number[] = [0, 1, 2].map((a) => Math.max(...corners.map((c) => c[a]!)));
  return { ordinal: 0, corners, low, high, centre: low.map((l, a) => (l + high[a]!) / 2) };
}

describe("spanMeshCrossingPlane", () => {
  test("spans the unit normal through a corner and allows the coplanar distance", () => {
    const plane: ISpatialQueryPlane = spanMeshCrossingPlane(triangle([0, 0, 3], [2, 0, 3], [0, 2, 3]))!;
    assert.deepEqual(plane.normal, [0, 0, 1]);
    assert.equal(plane.point[2], 3);
    assert.ok(plane.slack >= COPLANAR_DISTANCE && plane.slack < 2 * COPLANAR_DISTANCE);
  });

  test("allows a sliver more than a round triangle, for its normal is less certain", () => {
    const round: ISpatialQueryPlane = spanMeshCrossingPlane(triangle([0, 0, 0], [1, 0, 0], [0, 1, 0]))!;
    const sliver: ISpatialQueryPlane = spanMeshCrossingPlane(triangle([0, 0, 0], [1, 0, 0], [0, 1e-9, 0]))!;
    assert.ok(sliver.slack > round.slack);
  });

  test("spans nothing for a triangle without a normal", () => {
    assert.equal(spanMeshCrossingPlane(triangle([0, 0, 0], [1, 1, 1], [2, 2, 2])), undefined);
  });
});
