import { AutoMovieEngineLoftTopology } from "@automovie/engine";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("AutoMovieEngineLoftTopology", () => {
  test("zips unequal rings across the seam and advances the lower ring on a tie", () => {
    const indices: number[] = [90, 91, 92];
    AutoMovieEngineLoftTopology.zipper(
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
    AutoMovieEngineLoftTopology.cap(indices, [0, 1, 2], 5, false);
    AutoMovieEngineLoftTopology.cap(indices, [0, 1, 2], 6, true);
    assert.deepEqual(indices, [
      5, 0, 1, 5, 1, 2, 5, 2, 0,
      6, 1, 0, 6, 2, 1, 6, 0, 2,
    ]);
  });
});
