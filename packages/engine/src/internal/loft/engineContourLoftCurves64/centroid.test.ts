import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { centroid } from "./centroid";

describe("centroid", () => {
  test("averages the points component by component", () => {
    assert.deepEqual(
      centroid([
        [0, 0, 0],
        [4, 0, 2],
        [4, 6, 4],
        [0, 6, 2],
      ]),
      [2, 3, 2],
    );
  });

  test("returns the sole point of a single-point list", () => {
    assert.deepEqual(centroid([[1, -2, 3]]), [1, -2, 3]);
  });
});
