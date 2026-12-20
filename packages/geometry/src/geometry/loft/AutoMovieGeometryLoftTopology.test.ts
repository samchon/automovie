import { AutoMovieGeometryLoftTopology } from "./AutoMovieGeometryLoftTopology";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

describe("AutoMovieGeometryLoftTopology", () => {
  test("zips unequal rings across the seam and advances the lower ring on a tie", () => {
    const indices: number[] = [90, 91, 92];
    AutoMovieGeometryLoftTopology.zipper(
      indices,
      [2, 0, 1],
      [-Math.PI / 2, 0, Math.PI],
      [3, 4],
      [0, Math.PI],
    );
    assert.deepEqual(indices, [
      90, 91, 92,
      0, 3, 1,
      1, 3, 4,
      1, 4, 2,
      2, 4, 0,
      0, 4, 3,
    ]);
  });

  test("appends bottom and top cap fans with opposite winding", () => {
    const indices: number[] = [];
    AutoMovieGeometryLoftTopology.cap(indices, [0, 1, 2], 5, false);
    AutoMovieGeometryLoftTopology.cap(indices, [0, 1, 2], 6, true);
    assert.deepEqual(indices, [
      5, 0, 1, 5, 1, 2, 5, 2, 0,
      6, 1, 0, 6, 2, 1, 6, 0, 2,
    ]);
  });
});
