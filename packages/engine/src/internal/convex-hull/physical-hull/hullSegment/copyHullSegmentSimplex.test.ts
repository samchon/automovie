import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { copyHullSegmentSimplex } from "./copyHullSegmentSimplex";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";

describe("copyHullSegmentSimplex", () => {
  test("replaces the destination with the source's active vertices", () => {
    const p = { w: { x: 1, y: 0, z: 0 }, vertex: 0, end: 0, slot: 0 };
    const q = { w: { x: 0, y: 1, z: 0 }, vertex: 1, end: 1, slot: 1 };
    const to = createHullSegmentSimplex();
    to.size = 3;
    copyHullSegmentSimplex({ size: 2, vertices: [p, q, p], weights: [0.75, 0.25, 9, 9] }, to);
    assert.equal(to.size, 2);
    assert.deepEqual(to.vertices.slice(0, 2), [p, q]);
    assert.deepEqual(to.weights.slice(0, 2), [0.75, 0.25]);
  });
});
