import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { copyMeshStreams } from "./copyMeshStreams";
import { countMeshStreamBytes } from "./countMeshStreamBytes";
import { detachShapeMesh } from "./detachShapeMesh";

function panel(): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: null,
    colors: [1, 0, 0, 0, 1, 0, 0, 0, 1],
    reliefWeights: [1, 0.5, 0],
    indices: [0, 1, 2],
    skin: null,
  };
}

test("owns every array of a surface and counts eight bytes for each entry", (): void => {
  const mesh: IAutoMovieMesh = panel();
  const copy: IAutoMovieMesh = copyMeshStreams(mesh);
  assert.deepEqual(copy, mesh);
  assert.equal(countMeshStreamBytes(mesh), 8 * (9 + 9 + 9 + 3 + 3));
  assert.equal(countMeshStreamBytes(mesh, ["positions", "normals"]), 8 * (9 + 3 + 3));
  mesh.colors![0] = 0;
  mesh.positions[0] = 5;
  assert.equal(copy.colors![0], 1);
  assert.equal(copy.positions[0], 0);
});

test("keeps colors, relief and structures of a machine part through an edit", (): void => {
  const mesh: IAutoMovieMesh = {
    ...panel(),
    partSkin: { joints: ["lever"], binds: [], boneIndices: [], weights: [] },
  };
  const positions: number[] = [0, 0, 1, 1, 0, 1, 0, 1, 1];
  const edited: IAutoMovieMesh = detachShapeMesh(
    mesh,
    { colors: Float32Array.from(mesh.colors!), reliefWeights: Float32Array.of(1, 0.5, 0) },
    { positions },
  );
  assert.equal(edited.positions, positions);
  assert.equal(edited.normals, mesh.normals);
  assert.deepEqual(edited.colors, mesh.colors);
  assert.deepEqual(edited.reliefWeights, [1, 0.5, 0]);
  assert.equal(edited.partSkin, mesh.partSkin);
  assert.ok(!("contact" in edited));
});
