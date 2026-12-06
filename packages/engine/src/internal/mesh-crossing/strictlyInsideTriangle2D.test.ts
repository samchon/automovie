import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { strictlyInsideTriangle2D } from "./strictlyInsideTriangle2D";

describe("strictlyInsideTriangle2D", () => {
  const counter: number[][] = [
    [0, 0],
    [4, 0],
    [0, 4],
  ];

  test("accepts an interior point in either winding", () => {
    assert.equal(strictlyInsideTriangle2D(counter, [1, 1]), true);
    assert.equal(strictlyInsideTriangle2D([...counter].reverse(), [1, 1]), true);
  });

  test("refuses points on an edge, at a corner or outside", () => {
    assert.equal(strictlyInsideTriangle2D(counter, [2, 0]), false);
    assert.equal(strictlyInsideTriangle2D(counter, [0, 4]), false);
    assert.equal(strictlyInsideTriangle2D(counter, [3, 3]), false);
  });
});
