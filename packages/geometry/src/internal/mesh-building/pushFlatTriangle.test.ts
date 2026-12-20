import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { emptyMeshTarget } from "./emptyMeshTarget";
import { pushFlatTriangle } from "./pushFlatTriangle";

const ORIGIN = { x: 0, y: 0, z: 0 };

describe("pushFlatTriangle", () => {
  test("appends corners with their face normal and UVs and rebases each triangle's indices", () => {
    const mesh = emptyMeshTarget();
    // Counter-clockwise in z = 0: the normal is +z.
    pushFlatTriangle(mesh, [[ORIGIN, 0, 0], [{ x: 2, y: 0, z: 0 }, 2, 0], [{ x: 0, y: 2, z: 0 }, 0, 2]]);
    assert.deepEqual(mesh.positions, [0, 0, 0, 2, 0, 0, 0, 2, 0]);
    assert.deepEqual(mesh.uvs, [0, 0, 2, 0, 0, 2]);
    assert.deepEqual(mesh.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
    // z then x in y = 0: z cross x is +y.
    pushFlatTriangle(mesh, [[ORIGIN, 0, 0], [{ x: 0, y: 0, z: 1 }, 0, 1], [{ x: 1, y: 0, z: 0 }, 1, 0]]);
    assert.deepEqual(mesh.normals.slice(9), [0, 1, 0, 0, 1, 0, 0, 1, 0]);
    assert.deepEqual(mesh.indices, [0, 1, 2, 3, 4, 5]);
  });

  test("gives a collinear triangle a zero normal", () => {
    const mesh = emptyMeshTarget();
    pushFlatTriangle(mesh, [[ORIGIN, 0, 0], [{ x: 1, y: 0, z: 0 }, 1, 0], [{ x: 2, y: 0, z: 0 }, 2, 0]]);
    assert.deepEqual(mesh.normals, Array(9).fill(0));
  });

  test("writes only into the target it is given", () => {
    const mesh = emptyMeshTarget();
    const other = emptyMeshTarget();
    for (const field of ["positions", "normals", "uvs", "indices"] as const) assert.notEqual(mesh[field], other[field]);
    pushFlatTriangle(mesh, [[ORIGIN, 0, 0], [{ x: 1, y: 0, z: 0 }, 1, 0], [{ x: 0, y: 1, z: 0 }, 0, 1]]);
    assert.deepEqual(other, { positions: [], normals: [], uvs: [], indices: [] });
  });
});
