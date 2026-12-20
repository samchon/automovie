import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "./prepareConvexHull2D";

describe("prepareConvexHull2D", () => {
  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const hull = prepareConvexHull2D();

  test("returns the counter-clockwise XZ hull, ignoring interior points and y", () => {
    const corners: IAutoMovieVector3[] = [p(0, 0, 3), p(2, 0), p(2, 2, -1), p(0, 2)];
    const found: IAutoMovieVector3[] = hull([p(1, 1), corners[2]!, corners[0]!, corners[3]!, corners[1]!]);
    assert.deepEqual(found, corners);
  });

  test("drops repeated XZ positions before walking", () => {
    const found: IAutoMovieVector3[] = hull([p(0, 0), p(1, 0), p(0, 0, 4), p(0, 1)]);
    assert.equal(found.length, 3);
  });

  test("returns a collinear set's two extremes and two or fewer points as given", () => {
    assert.deepEqual(hull([p(0, 0), p(1, 1), p(3, 3)]), [p(0, 0), p(3, 3)]);
    assert.deepEqual(hull([p(4, 4), p(1, 1)]), [p(4, 4), p(1, 1)]);
    assert.deepEqual(hull([p(0, 0)]), [p(0, 0)]);
    assert.deepEqual(hull([]), []);
  });

  test("keeps both points that share the least x", () => {
    assert.equal(hull([p(0, 2), p(0, 0), p(2, 1)]).length, 3);
  });

  test("drops a repeated first corner and an interior point of a square", () => {
    const square: IAutoMovieVector3[] = [p(0, 0), p(2, 0), p(2, 2), p(0, 2)];
    assert.deepEqual(new Set(hull([...square, square[0]!, p(1, 1)])), new Set(square));
  });
});
