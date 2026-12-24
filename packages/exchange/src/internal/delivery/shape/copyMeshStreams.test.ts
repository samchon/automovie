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
  mesh.colors![0] = 0;
  mesh.positions[0] = 5;
  assert.equal(copy.colors![0], 1);
  assert.equal(copy.positions[0], 0);
});

test("copies a typed array of a surface in its own width", (): void => {
  const positions: Float32Array = Float32Array.from(panel().positions);
  const indices: Uint16Array = Uint16Array.of(0, 1, 2);
  const mesh: IAutoMovieMesh = { positions, normals: null, uvs: null, indices, skin: null };
  const copy: IAutoMovieMesh = copyMeshStreams(mesh);
  assert.equal(countMeshStreamBytes(mesh), 4 * 9 + 2 * 3);
  positions[0] = 5;
  indices[0] = 1;
  assert.deepEqual(copy.positions, Float32Array.from(panel().positions));
  assert.deepEqual(copy.indices, Uint16Array.of(0, 1, 2));
});

test("owns and counts the further coordinate sets of a labelled panel", (): void => {
  const mesh: IAutoMovieMesh = { ...panel(), moreUvs: [[0, 0, 1, 0, 0, 1], [1, 1, 0, 1, 1, 0]] };
  const copy: IAutoMovieMesh = copyMeshStreams(mesh);
  assert.deepEqual(copy, mesh);
  assert.equal(countMeshStreamBytes(mesh) - countMeshStreamBytes(panel()), 8 * 12);
  mesh.moreUvs![1]![0] = 5;
  assert.equal(copy.moreUvs![1]![0], 1);
});

test("keeps colors, relief and structures of a machine part through an edit", (): void => {
  const mesh: IAutoMovieMesh = {
    ...panel(),
    partSkin: { joints: ["lever"], binds: [], boneIndices: [], weights: [] },
  };
  const positions: number[] = [0, 0, 1, 1, 0, 1, 0, 1, 1];
  const colors: Float32Array = Float32Array.from(mesh.colors!);
  const reliefWeights: Float32Array = Float32Array.of(1, 0.5, 0);
  const edited: IAutoMovieMesh = detachShapeMesh(mesh, { colors, reliefWeights }, { positions });
  assert.equal(edited.positions, positions);
  assert.equal(edited.normals, mesh.normals);
  // The prepared arrays themselves, not copies of them.
  assert.equal(edited.colors, colors);
  assert.equal(edited.reliefWeights, reliefWeights);
  assert.equal(edited.partSkin, mesh.partSkin);
  assert.ok(!("contact" in edited));
});
