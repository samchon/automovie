import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { splitBernsteinVector } from "./splitBernsteinVector";

describe("splitBernsteinVector", () => {
  test("halves 2t(1 - t) into its two restricted quadratics", () => {
    // Left: 2(t/2)(1 - t/2) = t - t^2/2 has controls [0, 1/2, 1/2];
    // right: the mirror image [1/2, 1/2, 0].
    const [left, right] = splitBernsteinVector(
      [[0, 0, 0], [1, 0, 0], [0, 0, 0]],
      0.5,
    );
    assert.deepEqual(left, [[0, 0, 0], [0.5, 0, 0], [0.5, 0, 0]]);
    assert.deepEqual(right, [[0.5, 0, 0], [0.5, 0, 0], [0, 0, 0]]);
  });

  test("returns a collapsed left child and copied right child at t = 0", () => {
    const c: AutoMovieVector3Tuple[] = [[1, 2, 3], [4, 5, 6]];
    const [left, right] = splitBernsteinVector(c, 0);
    assert.deepEqual(left, [[1, 2, 3], [1, 2, 3]]);
    assert.deepEqual(right, c);
    assert.notEqual(right[0], c[0]);
  });

  test("returns a copied left child and collapsed right child at t = 1", () => {
    const [left, right] = splitBernsteinVector([[1, 2, 3], [4, 5, 6]], 1);
    assert.deepEqual(left, [[1, 2, 3], [4, 5, 6]]);
    assert.deepEqual(right, [[4, 5, 6], [4, 5, 6]]);
  });
});
