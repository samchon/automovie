import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareClosestPointOnSegmentXZ } from "./prepareClosestPointOnSegmentXZ";

const point = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("prepareClosestPointOnSegmentXZ", () => {
  test("clamps the horizontal projection to the segment's ends", () => {
    const project = prepareClosestPointOnSegmentXZ(point(0, 0, 0), point(2, 0, 0));
    assert.deepEqual(project(point(-1, 0, 0)), point(0, 0, 0));
    assert.deepEqual(project(point(1, 0, 1)), point(1, 0, 0));
    assert.deepEqual(project(point(3, 0, 0)), point(2, 0, 0));
  });

  test("returns the point of a collapsed segment and keeps sub-nanometre projections", () => {
    assert.deepEqual(prepareClosestPointOnSegmentXZ(point(0, 0, 0), point(0, 0, 0))(point(3, 0, 0)), point(0, 0, 0));
    const middle = point(5e-11, 0, 0);
    assert.ok(Math.abs(prepareClosestPointOnSegmentXZ(point(0, 0, 0), point(1e-10, 0, 0))(middle).x - middle.x) <= 1e-25);
  });
});
