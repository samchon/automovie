import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateBernsteinGrid } from "./evaluateBernsteinGrid";

describe("evaluateBernsteinGrid", () => {
  test("evaluates each cross-path column along the outer parameter", () => {
    // Rows move linearly from x = 0 to x = 2; the cross path keeps y.
    assert.deepEqual(
      evaluateBernsteinGrid(
        [
          [[0, 0, 0], [0, 1, 0]],
          [[2, 0, 0], [2, 1, 0]],
        ],
        0.5,
      ),
      [[1, 0, 0], [1, 1, 0]],
    );
  });

  test("returns the last row at the outer end", () => {
    assert.deepEqual(
      evaluateBernsteinGrid([[[0, 0, 0]], [[1, 2, 3]], [[5, 6, 7]]], 1),
      [[5, 6, 7]],
    );
  });
});
