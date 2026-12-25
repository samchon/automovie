import * as AutoMovieGeometrySegmentGeometryOperations from "../../operations/AutoMovieGeometrySegmentGeometryOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareSegmentTriangleDistance } from "./prepareSegmentTriangleDistance";

const prepareClosestSegment = AutoMovieGeometrySegmentGeometryOperations.prepareClosestSegment;

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const TRIANGLE: IAutoMovieVector3[] = [v(0, 0, 0), v(1, 0, 0), v(0, 1, 0)];
const read = prepareSegmentTriangleDistance(TRIANGLE);
const distance = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => read(prepareClosestSegment(a, b), b);

describe("prepareSegmentTriangleDistance", () => {
  test("measures a segment above the face by its nearer end's height", () => {
    assert.equal(distance(v(0.2, 0.2, 2), v(0.2, 0.2, 1)), 1);
  });

  test("is zero for a segment piercing the face and positive for one passing outside it", () => {
    assert.equal(distance(v(0.2, 0.2, -1), v(0.2, 0.2, 1)), 0);
    // Through the plane at (2, 2, 0), outside: the nearest triangle point is on edge QR.
    assert.ok(Math.abs(distance(v(2, 2, -1), v(2, 2, 1)) - 1.5 * Math.SQRT2) <= 1e-15);
  });

  test("measures to an edge or a corner when the segment lies beside the triangle", () => {
    assert.equal(distance(v(2, 0, 0), v(3, 0, 0)), 1);
    assert.equal(distance(v(0.5, -1, 0), v(0.5, -2, 0)), 1);
    // Parallel to edge PQ, one below the plane and one beside it.
    assert.ok(Math.abs(distance(v(0, -1, -1), v(1, -1, -1)) - Math.SQRT2) <= 1e-15);
  });
});
