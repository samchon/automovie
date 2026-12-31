import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkLoftManifold } from "./checkLoftManifold";

describe("checkLoftManifold", () => {
  const tet = (a: number, b: number, c: number, d: number): number[] => [
    a, c, b,
    a, b, d,
    b, c, d,
    c, a, d,
  ];

  test("accepts closed oriented manifold shells and counts connected components", () => {
    const single = checkLoftManifold(tet(0, 1, 2, 3), 4);
    assert.deepEqual(single, { manifold: true, components: 1, pinchVertices: 0 });

    const two = checkLoftManifold([...tet(0, 1, 2, 3), ...tet(4, 5, 6, 7)], 8);
    assert.deepEqual(two, { manifold: true, components: 2, pinchVertices: 0 });
  });

  test("rejects two closed oriented shells sharing a pinch vertex even though every half-edge pairs", () => {
    // Two closed tetrahedra touching at vertex 0: every directed edge has an exact
    // opposite twin, yet vertex 0 has two disjoint fan cycles (a non-manifold pinch vertex).
    const pinched: number[] = [...tet(0, 1, 2, 3), ...tet(0, 4, 5, 6)];
    const result = checkLoftManifold(pinched, 7);
    assert.equal(result.manifold, false);
    assert.equal(result.pinchVertices, 1);
    assert.equal(result.components, 1);
  });

  test("rejects open boundaries and duplicate directed half-edges", () => {
    // Missing one face of a tetrahedron -> open boundary.
    assert.equal(checkLoftManifold(tet(0, 1, 2, 3).slice(0, 9), 4).manifold, false);
    // Duplicate directed half-edge.
    assert.equal(checkLoftManifold([0, 1, 2, 0, 1, 3], 4).manifold, false);
  });
});
