import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { orient2d } from "./orient2d";

describe("orient2d", () => {
  test("is twice the signed area: positive counter-clockwise", () => {
    assert.equal(orient2d([0, 0], [1, 0], [0, 1]), 1);
    assert.equal(orient2d([0, 0], [0, 1], [1, 0]), -1);
    assert.equal(orient2d([1, 1], [4, 1], [1, 5]), 12);
  });

  test("is zero for collinear points", () => {
    assert.equal(orient2d([0, 0], [1, 1], [3, 3]), 0);
  });
});
