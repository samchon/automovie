import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameMultiply } from "./humanSegmentFrameMultiply";

// A quarter turn about Z, and one about X.
const Z: AutoMovieMatrix3Tuple = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];
const X: AutoMovieMatrix3Tuple = [[1, 0, 0], [0, 0, -1], [0, 1, 0]];

describe("humanSegmentFrameMultiply", () => {
  test("sums row-by-column products", () => {
    assert.deepEqual(
      humanSegmentFrameMultiply(
        [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
        [[1, 0, 2], [0, 1, 0], [3, 0, 1]],
      ),
      [[10, 2, 5], [22, 5, 14], [34, 8, 23]],
    );
  });

  test("keeps the order of noncommuting turns", () => {
    assert.deepEqual(humanSegmentFrameMultiply(Z, X), [[0, 0, 1], [1, 0, 0], [0, 1, 0]]);
    assert.deepEqual(humanSegmentFrameMultiply(X, Z), [[0, -1, 0], [0, 0, -1], [1, 0, 0]]);
  });
});
