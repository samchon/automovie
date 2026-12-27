import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identifyHumanBodyRows } from "./identifyHumanBodyRows";

test("body points remain distinct across rounding without changing the unregistered mesh", () => {
  const mesh: IAutoMovieMesh = {
    positions: Float32Array.of(1, 0, 0, 1 + 1 / 67108864, 0, 0, 1, 1, 0),
    indices: [0, 1, 2], normals: null, uvs: null, skin: null,
  };
  assert.equal(identifyHumanBodyRows(mesh), mesh);
  mesh.skin = {
    joints: ["post", "boom"], influences: 2, method: "dual-quaternion",
    boneIndices: [0, 1, 0, 1, 0, 1], weights: [1, 0, 1, 0, 1, 0],
    correctives: {
      moved: [0],
      folds: [{
        swings: [{
          bone: "boom", parent: "post",
          axis: { x: 0, y: 1, z: 0 }, toward: { x: -1, y: 0, z: 0 },
        }],
        center: { x: 1, y: 0, z: 0 }, radius: { x: 1, y: 1, z: 1 },
        plateau: 0.3, share: 0.5, from: 0.2, to: 1.2, passes: 1,
      }],
    },
  };
  const body = identifyHumanBodyRows(mesh);
  assert.equal(mesh.positions[0], mesh.positions[3]);
  assert.equal(body.positions, mesh.positions);
  assert.equal(body.skin, mesh.skin);
  assert.equal(mesh.physicalVertices, undefined);
  assert.deepEqual(body.physicalVertices?.vertices, [0, 1, 2]);
  assert.equal(body.physicalVertices?.sources.length, 1);
  assert.equal(identifyHumanBodyRows(body), body);
  const supplied: IAutoMovieMesh = {
    ...mesh,
    physicalVertices: { sources: body.physicalVertices!.sources, vertices: [0, null, 2] },
  };
  assert.equal(identifyHumanBodyRows(supplied), supplied);
  assert.deepEqual(supplied.physicalVertices!.vertices, [0, null, 2]);
});
