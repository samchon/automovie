import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBernsteinHermiteGrid } from "./prepareBernsteinHermiteGrid";

describe("prepareBernsteinHermiteGrid", () => {
  test("places the inner rows a third of the chart along each end derivative", () => {
    // Path x = 3s over length 1: controls 0, 1, 2, 3 reproduce it exactly.
    assert.deepEqual(
      prepareBernsteinHermiteGrid(
        [[0, 0, 0]],
        [[3, 0, 0]],
        [[3, 0, 0]],
        [[3, 0, 0]],
        1,
      ),
      [[[0, 0, 0]], [[1, 0, 0]], [[2, 0, 0]], [[3, 0, 0]]],
    );
  });

  test("elevates every input path to the highest cross-path degree", () => {
    // The constant end and derivatives become lines; the derivative row
    // offsets scale with length / 3 = 2.
    assert.deepEqual(
      prepareBernsteinHermiteGrid(
        [[0, 0, 0], [0, 2, 0]],
        [[4, 0, 0]],
        [[1, 0, 0]],
        [[0, 0, 1]],
        6,
      ),
      [
        [[0, 0, 0], [0, 2, 0]],
        [[2, 0, 0], [2, 2, 0]],
        [[4, 0, -2], [4, 0, -2]],
        [[4, 0, 0], [4, 0, 0]],
      ],
    );
  });
});
