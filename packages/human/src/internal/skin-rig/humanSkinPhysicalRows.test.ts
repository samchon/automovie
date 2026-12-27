import type { IAutoMovieMesh, IAutoMovieMeshPhysicalVertices } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanSkinPhysicalRows } from "./humanSkinPhysicalRows";
import { registeredSkinMesh } from "./registeredSkinMesh";

test("empty, unassigned and invalid physical rows stay distinct", () => {
  const mesh: IAutoMovieMesh = {
    positions: [], indices: [], normals: null, uvs: null, skin: null,
  };
  function rows(): IAutoMovieMeshPhysicalVertices[] {
    const result: IAutoMovieMeshPhysicalVertices[] = [];
    humanSkinPhysicalRows(
      { revision: "test", bodyMesh: mesh, eyeMeshes: [], mouthMeshes: [] },
      (_, table) => result.push(table),
    );
    return result;
  }
  assert.deepEqual(rows(), [{ sources: [], vertices: [] }]);
  const source = { domain: "point", id: 0, count: Number.MAX_SAFE_INTEGER };
  mesh.physicalVertices = { sources: [source], vertices: [] };
  assert.equal(rows()[0], mesh.physicalVertices);
  mesh.positions = [0, 0, 0];
  assert.throws(rows, /physical rows/);
  assert.throws(() => registeredSkinMesh("body", mesh, null), /physical rows/);
  for (const reference of [-1, 0.5, source.count]) {
    mesh.physicalVertices.vertices[0] = reference;
    assert.throws(rows, /physical source/);
    assert.throws(() => registeredSkinMesh("body", mesh, null), /physical source/);
  }
  mesh.physicalVertices.vertices[0] = null;
  assert.throws(rows, /Too many/);
  --source.count;
  assert.deepEqual(rows()[0]!.vertices, [source.count]);
  assert.equal(rows()[0]!.sources.length, 2);
  assert.deepEqual(mesh.physicalVertices.vertices, [null]);
  for (const map of [[0, 0], [1], [-1]])
    assert.throws(() => registeredSkinMesh("body", mesh, Int32Array.from(map)), /row/);
  assert.deepEqual(registeredSkinMesh("body", mesh, Int32Array.of(-1, 0)).rows, [1]);
});
