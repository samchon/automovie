import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { limitSubdivisionRingCross } from "./limitSubdivisionRingCross";

describe("limitSubdivisionRingCross", () => {
  test("is the right-handed cross product", () => {
    assert.deepEqual(limitSubdivisionRingCross([0, 1, 0], [0, 0, 1]), [1, 0, 0]);
    assert.deepEqual(limitSubdivisionRingCross([2, 3, 4], [5, 6, 7]), [-3, 6, -3]);
  });
});
