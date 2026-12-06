import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { hasArea } from "./hasArea";

describe("hasArea", () => {
  test("accepts points that span a plane", () => {
    assert.equal(
      hasArea([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ]),
      true,
    );
  });

  test("rejects fewer than three points, one repeated point and a line", () => {
    assert.equal(hasArea([[0, 0, 0], [1, 0, 0]]), false);
    assert.equal(hasArea([[1, 1, 1], [1, 1, 1], [1, 1, 1]]), false);
    assert.equal(hasArea([[0, 0, 0], [0, 0, 0], [1, 1, 1], [3, 3, 3]]), false);
  });

  test("measures the line from the first point that differs from the origin", () => {
    // The origin repeats before the axis point; the last point leaves the line.
    assert.equal(hasArea([[0, 0, 0], [0, 0, 0], [2, 0, 0], [5, 0, 1e-300]]), true);
  });
});
