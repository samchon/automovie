import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanInteractionMeshSideTriple } from "./humanInteractionMeshSideTriple";

describe("humanInteractionMeshSideTriple", () => {
  const X = { x: 1, y: 0, z: 0 };
  const Y = { x: 0, y: 1, z: 0 };
  const Z = { x: 0, y: 0, z: 1 };

  test("is +1 for a right-handed unit basis and -1 for a left-handed one", () => {
    assert.equal(humanInteractionMeshSideTriple(X, Y, Z), 1);
    assert.equal(humanInteractionMeshSideTriple(X, Z, Y), -1);
  });

  test("keeps its sign under cyclic order and is six times the tetrahedron's signed volume", () => {
    const a = { x: 1, y: 0.2, z: 0 };
    const b = { x: 0.1, y: 2, z: 0.3 };
    const c = { x: -0.2, y: 0.4, z: 3 };
    const t: number = humanInteractionMeshSideTriple(a, b, c);
    assert.ok(Math.abs(humanInteractionMeshSideTriple(b, c, a) - t) < 1e-12);
    assert.ok(Math.abs(humanInteractionMeshSideTriple(c, a, b) - t) < 1e-12);
    // det [a; b; c] by cofactor expansion along the first row.
    const det: number = a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x);
    assert.ok(Math.abs(t - det) < 1e-12);
  });

  test("vanishes for coplanar edges", () => {
    assert.equal(humanInteractionMeshSideTriple(X, Y, { x: 2, y: -3, z: 0 }), 0);
  });
});
