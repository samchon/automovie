import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centroid } from "./centroid";

describe("centroid", () => {
  test("averages one axis of the addressed triangle's three corners", () => {
    // Two triangles; the second's corners are (3, 6, 9), (4, 7, 10), (8, 2, 5).
    const corner: Float64Array = Float64Array.from([
      0, 0, 0, 1, 1, 1, 2, 2, 2,
      3, 6, 9, 4, 7, 10, 8, 2, 5,
    ]);
    assert.deepEqual([0, 1, 2].map((axis: number): number => centroid(corner, 1, axis)), [5, 5, 8]);
  });

  test("stays finite and exact where the plain sum overflows", () => {
    const big: number = Number.MAX_VALUE * 0.75;
    const corner: Float64Array = Float64Array.from([big, 0, 0, big, 0, 0, big, 0, 0]);
    // big + big overflows; the scaled mean returns big itself.
    assert.equal(centroid(corner, 0, 0), big);
    assert.equal(centroid(Float64Array.from([big, 0, 0, -big, 0, 0, 0, 0, 0]), 0, 0), 0);
  });
});
