import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { combineHullSegmentSimplex } from "./combineHullSegmentSimplex";

describe("combineHullSegmentSimplex", () => {
  const p = { w: { x: 2, y: 0, z: 0 }, vertex: 0, end: 0, slot: 0 };
  const q = { w: { x: 0, y: 4, z: 0 }, vertex: 1, end: 1, slot: 1 };

  test("writes the weighted sum of the active vertices", () => {
    const out = { x: 9, y: 9, z: 9 };
    assert.equal(combineHullSegmentSimplex({ size: 2, vertices: [p, q], weights: [0.5, 0.25, 7, 7] }, out), out);
    assert.deepEqual(out, { x: 1, y: 1, z: 0 });
  });

  test("writes the origin for an empty simplex", () => {
    assert.deepEqual(combineHullSegmentSimplex({ size: 0, vertices: [p], weights: [1] }, { x: 9, y: 9, z: 9 }), {
      x: 0,
      y: 0,
      z: 0,
    });
  });
});
