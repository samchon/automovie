import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { gridSolidMeshBend } from "./gridSolidMeshBend";

describe("gridSolidMeshBend", () => {
  const p: [number, number, number] = [0, 0, 0];
  const q: [number, number, number] = [1, 0, 0];
  const r: [number, number, number] = [1, 1, 0];

  test("reads zero for a planar quadrilateral", () => {
    assert.equal(gridSolidMeshBend(p, q, r, [0, 1, 0]), 0);
  });

  test("reads the angle between the two triangles' normals", () => {
    // n1 = (0, 0, 1); n2 = (1, 1, 0) x (0, 0, 1) = (1, -1, 0).
    assert.equal(gridSolidMeshBend(p, q, r, [0, 0, 1]), Math.PI / 2);
    // n2 = (1, 1, 0) x (0, 1, 1) = (1, -1, 1).
    assert.ok(Math.abs(gridSolidMeshBend(p, q, r, [0, 1, 1]) - Math.acos(1 / Math.sqrt(3))) < 1e-15);
  });

  test("reads a full fold as π", () => {
    // s lies on q's side of the diagonal, so the second triangle folds back over the first.
    assert.ok(Math.abs(gridSolidMeshBend(p, q, r, [2, 1, 0]) - Math.PI) < 1e-7);
  });

  test("reads zero for a degenerate triangle", () => {
    assert.equal(gridSolidMeshBend(p, p, r, [0, 1, 0]), 0);
    assert.equal(gridSolidMeshBend(p, q, r, [2, 2, 0]), 0);
  });
});
