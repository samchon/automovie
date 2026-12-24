import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { triangleIndicesOf } from "./triangleIndicesOf";

function mesh(positions: number[], indices: number[] | null): IAutoMovieMesh {
  return { positions, indices, normals: null, uvs: null, skin: null };
}

describe("triangleIndicesOf", () => {
  test("keeps an indexed mesh's own array and numbers an unindexed mesh's vertices", () => {
    const indices: number[] = [2, 1, 0];
    assert.equal(triangleIndicesOf(mesh(new Array<number>(9).fill(0), indices), "Mesh"), indices);
    const typed: Uint16Array = Uint16Array.of(2, 1, 0);
    assert.equal(triangleIndicesOf({ ...mesh([], null), positions: new Float32Array(9), indices: typed }, "Mesh"), typed);
    assert.deepEqual(triangleIndicesOf(mesh(new Array<number>(18).fill(0), null), "Mesh"), [0, 1, 2, 3, 4, 5]);
  });

  test("refuses partial positions and indices outside the admitted vertices", () => {
    assert.throws(() => triangleIndicesOf(mesh([0, 0], null), "Cloth"), /Cloth needs positions in whole xyz triples/);
    assert.throws(() => triangleIndicesOf(mesh(new Array<number>(9).fill(0), [0, 1, 3]), "Cloth"), /Cloth indexes a vertex/);
    assert.throws(() => triangleIndicesOf(mesh(new Array<number>(9).fill(0), [0, 1, -1]), "Cloth"), /Cloth indexes a vertex the mesh does not carry/);
    assert.throws(() => triangleIndicesOf(mesh(new Array<number>(9).fill(0), [0, 1]), "Cloth"), /Cloth needs triangle indices in threes/);
    // Four unindexed vertices leave a partial triangle.
    assert.throws(() => triangleIndicesOf(mesh(new Array<number>(12).fill(0), null), "Cloth"), /Cloth needs triangle indices in threes/);
  });
});
