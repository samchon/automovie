import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalsOf } from "./normalsOf";

// Two triangles folded 90 degrees along the shared edge (0,0,0)-(1,0,0): one in z = 0 facing +z, one in y = 0 facing -y.
const POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const INDICES: number[] = [0, 1, 2, 3, 4, 5];

describe("normalsOf", () => {
  test("normalizes the area-weighted face normals at each vertex", () => {
    const normals: number[] = normalsOf(POSITIONS, INDICES, []);
    assert.deepEqual(normals.slice(0, 3), [0, 0, 1]);
    assert.deepEqual(normals.slice(9, 12), [0, -1, 0]);
  });

  test("pools the normals of a declared seam group", () => {
    const normals: number[] = normalsOf(POSITIONS, INDICES, [[0, 3], [1, 4]]);
    const h: number = Math.SQRT1_2;
    for (const vertex of [0, 1, 3, 4]) {
      const [x, y, z] = normals.slice(3 * vertex, 3 * vertex + 3);
      assert.ok(Math.abs(x!) <= 1e-16 && Math.abs(y! + h) <= 1e-15 && Math.abs(z! - h) <= 1e-15);
    }
    assert.deepEqual(normals.slice(6, 9), [0, 0, 1]);
  });

  test("weights by area, so a larger face dominates a shared vertex", () => {
    // Faces of twice-areas 1 (+z) and 3 (-y) at vertex 0 sum to (0, -3, 1).
    const normals: number[] = normalsOf([0, 0, 0, 1, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 1], [0, 1, 2, 0, 3, 4], []);
    const length: number = Math.hypot(3, 1);
    assert.ok(Math.abs(normals[1]! + 3 / length) <= 1e-15 && Math.abs(normals[2]! - 1 / length) <= 1e-15);
  });
});
