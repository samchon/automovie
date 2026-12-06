import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";
import { createHullSegmentWorkspace } from "./createHullSegmentWorkspace";
import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { reduceHullSegmentSimplex } from "./reduceHullSegmentSimplex";

describe("reduceHullSegmentSimplex", () => {
  const at = (x: number, y: number, z: number): IHullSegmentVertex => ({ w: { x, y, z }, vertex: 0, end: 0, slot: 0 });
  const simplex = (...vertices: IHullSegmentVertex[]): IHullSegmentSimplex => ({
    size: vertices.length,
    vertices,
    weights: vertices.map(() => 0),
  });

  test("keeps a lone vertex", () => {
    const p = at(1, 2, 3);
    const out = createHullSegmentSimplex();
    assert.equal(reduceHullSegmentSimplex(simplex(p), out, createHullSegmentWorkspace()), true);
    assert.deepEqual([out.size, out.vertices[0], out.weights[0]], [1, p, 1]);
  });

  test("reduces a segment to its nearest point", () => {
    const p = at(-1, 1, 0);
    const q = at(1, 1, 0);
    const out = createHullSegmentSimplex();
    assert.equal(reduceHullSegmentSimplex(simplex(p, q), out, createHullSegmentWorkspace()), true);
    assert.deepEqual(out.weights.slice(0, out.size), [0.5, 0.5]);
  });

  test("reduces a tetrahedron to the face nearest the origin", () => {
    // The face z = 1 holds the nearest point (0, 0, 1); s lies above it.
    const p = at(-1, -1, 1);
    const q = at(3, -1, 1);
    const r = at(-1, 3, 1);
    const out = createHullSegmentSimplex();
    assert.equal(reduceHullSegmentSimplex(simplex(p, q, r, at(-1, -1, 5)), out, createHullSegmentWorkspace()), true);
    assert.deepEqual(out.vertices.slice(0, out.size), [p, q, r]);
    assert.deepEqual(out.weights.slice(0, out.size), [0.5, 0.25, 0.25]);
  });

  test("reports an origin inside the tetrahedron", () => {
    const tetrahedron = simplex(at(-1, -1, -1), at(3, -1, -1), at(-1, 3, -1), at(-1, -1, 3));
    assert.equal(reduceHullSegmentSimplex(tetrahedron, createHullSegmentSimplex(), createHullSegmentWorkspace()), false);
  });
});
