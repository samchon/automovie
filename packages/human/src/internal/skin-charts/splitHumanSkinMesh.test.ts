import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { splitHumanSkinMesh } from "./splitHumanSkinMesh";

test("a copy along a seam takes every further set of texture coordinates from its source", (): void => {
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null,
    moreUvs: [Float32Array.of(0, 0, 0.5, 0, 0, 0.5), [1, 2, 3, 4, 5, 6]],
  };
  const layout: Parameters<typeof splitHumanSkinMesh>[1] = {
    sources: Int32Array.of(0, 1, 2, 1), indices: Uint32Array.of(0, 3, 2), uvs: Float32Array.of(0, 0, 1, 0, 0, 1, 0.5, 0.5),
  };
  const split: IAutoMovieMesh = splitHumanSkinMesh(mesh, layout, undefined);
  assert.deepEqual(split.uvs, layout.uvs);
  assert.deepEqual(split.moreUvs, [Float32Array.of(0, 0, 0.5, 0, 0, 0.5, 0.5, 0), [1, 2, 3, 4, 5, 6, 3, 4]]);
  assert.ok(!("moreUvs" in splitHumanSkinMesh({ ...mesh, moreUvs: undefined }, layout, undefined)));
});
