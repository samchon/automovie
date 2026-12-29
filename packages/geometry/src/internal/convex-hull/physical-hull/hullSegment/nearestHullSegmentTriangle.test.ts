import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { nearestHullSegmentTriangle } from "./nearestHullSegmentTriangle";

describe("nearestHullSegmentTriangle", () => {
  const at = (x: number, y: number, z: number): IHullSegmentVertex => ({ w: { x, y, z }, vertex: 0, end: 0, slot: 0 });

  test("weights all corners when the foot lies inside the face", () => {
    // (0, 0, 1) = p + (q − p) / 4 + (r − p) / 4.
    const p = at(-1, -1, 1);
    const q = at(3, -1, 1);
    const r = at(-1, 3, 1);
    const out = createHullSegmentSimplex();
    const weights: Float64Array = new Float64Array(3);
    nearestHullSegmentTriangle(p, q, r, out, weights);
    const next = createHullSegmentSimplex();
    nearestHullSegmentTriangle(at(0, 4, 0), at(-1, 1, 0), at(1, 1, 0), next, weights);
    assert.deepEqual(next.weights.slice(0, next.size), [0.5, 0.5]);
    assert.equal(out.size, 3);
    assert.deepEqual(out.vertices.slice(0, 3), [p, q, r]);
    assert.deepEqual(out.weights.slice(0, 3), [0.5, 0.25, 0.25]);
  });

  test("keeps a corner region's vertex", () => {
    const p = at(1, 1, 0);
    const out = createHullSegmentSimplex();
    nearestHullSegmentTriangle(p, at(2, 1, 0), at(1, 2, 0), out, new Float64Array(3));
    assert.deepEqual([out.size, out.vertices[0], out.weights[0]], [1, p, 1]);
  });

  test("keeps an edge region's two vertices", () => {
    // The foot (0, 1, 0) is the midpoint of p q; r lies beyond on the far side.
    const p = at(-1, 1, 0);
    const q = at(1, 1, 0);
    const out = createHullSegmentSimplex();
    nearestHullSegmentTriangle(p, q, at(0, 3, 0), out, new Float64Array(3));
    assert.deepEqual(out.vertices.slice(0, out.size), [p, q]);
    assert.deepEqual(out.weights.slice(0, out.size), [0.5, 0.5]);
  });
});
