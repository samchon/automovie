import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { meshOf } from "./meshOf";

/**
 * A right triangle of twice-area 4 in z = 0, one of twice-area 1 in y = 0
 * whose vertex 5 sits on vertex 0, and an unused vertex 6.
 */
const POSITIONS: number[] = [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 9, 9, 9];
const INDICES: number[] = [0, 1, 2, 5, 3, 4];

describe("meshOf", () => {
  test("borrows the buffers and gives each vertex its face normal and an unused one zero", () => {
    const mesh = meshOf(POSITIONS, INDICES);
    assert.equal(mesh.positions, POSITIONS);
    assert.equal(mesh.indices, INDICES);
    assert.deepEqual([mesh.uvs, mesh.skin], [null, null]);
    assert.deepEqual(mesh.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0]);
  });

  test("pools area-weighted normals only across a named alias group", () => {
    // (0, 0, 4) + (0, 1, 0) normalized at vertices 0 and 5.
    const pooled = meshOf(POSITIONS, INDICES, null, [[0, 5]]).normals!;
    const norm: number = Math.sqrt(17);
    for (const vertex of [0, 5]) {
      const offset: number = vertex * 3;
      assert.ok(Math.abs(pooled[offset]!) <= 1e-15);
      assert.ok(Math.abs(pooled[offset + 1]! - 1 / norm) <= 1e-15);
      assert.ok(Math.abs(pooled[offset + 2]! - 4 / norm) <= 1e-15);
    }
    assert.deepEqual(pooled.slice(3, 15), meshOf(POSITIONS, INDICES).normals!.slice(3, 15));
  });
});
