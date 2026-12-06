import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { nearestHullSegmentEdge } from "./nearestHullSegmentEdge";

describe("nearestHullSegmentEdge", () => {
  const at = (x: number, y: number, z: number): IHullSegmentVertex => ({ w: { x, y, z }, vertex: 0, end: 0, slot: 0 });

  test("weights both ends when the foot lies inside the segment", () => {
    const p = at(-1, 1, 0);
    const q = at(1, 1, 0);
    const out = createHullSegmentSimplex();
    nearestHullSegmentEdge(p, q, out);
    assert.equal(out.size, 2);
    assert.deepEqual([out.vertices[0], out.vertices[1]], [p, q]);
    assert.deepEqual(out.weights.slice(0, 2), [0.5, 0.5]);
  });

  test("keeps the nearer end when the foot lies beyond it", () => {
    const out = createHullSegmentSimplex();
    const p = at(1, 0, 0);
    nearestHullSegmentEdge(p, at(2, 0, 0), out);
    assert.deepEqual([out.size, out.vertices[0], out.weights[0]], [1, p, 1]);
    const q = at(-1, 0, 0);
    nearestHullSegmentEdge(at(-2, 0, 0), q, out);
    assert.deepEqual([out.size, out.vertices[0], out.weights[0]], [1, q, 1]);
  });

  test("keeps the first end of a degenerate segment", () => {
    const out = createHullSegmentSimplex();
    const p = at(1, 1, 1);
    nearestHullSegmentEdge(p, at(1, 1, 1), out);
    assert.deepEqual([out.size, out.vertices[0]], [1, p]);
  });
});
