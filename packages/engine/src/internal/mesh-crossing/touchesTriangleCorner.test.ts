import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { touchesTriangleCorner } from "./touchesTriangleCorner";

describe("touchesTriangleCorner", () => {
  const triangle: number[][] = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ];

  test("matches any corner by exact coordinates", () => {
    assert.equal(touchesTriangleCorner([0, 1, 0], triangle), true);
    assert.equal(touchesTriangleCorner([1, 0, 0], triangle), true);
  });

  test("refuses a point one ulp away or inside", () => {
    assert.equal(touchesTriangleCorner([1 + 2 ** -52, 0, 0], triangle), false);
    assert.equal(touchesTriangleCorner([0.25, 0.25, 0], triangle), false);
  });
});
