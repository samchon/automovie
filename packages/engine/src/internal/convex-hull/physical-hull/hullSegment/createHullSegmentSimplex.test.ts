import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";

describe("createHullSegmentSimplex", () => {
  test("starts empty with four weight slots", () => {
    const simplex = createHullSegmentSimplex();
    assert.equal(simplex.size, 0);
    assert.equal(simplex.vertices.length, 4);
    assert.deepEqual(simplex.weights, [0, 0, 0, 0]);
  });
});
