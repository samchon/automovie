import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinTurnBack } from "./prepareHumanSkinTurnBack";

test("inverse skinning reads a pose's vertex rows only on its first shift", (): void => {
  const mesh: IAutoMovieMesh = {
    positions: [1, 0, 0, 2, 0, 0], indices: null, normals: null, uvs: null,
    skin: {
      joints: ["bone"], method: "linear", boneIndices: [0, 0, 0, 0, 0, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0],
    },
  };
  const bones: IAutoMovieResolvedBone[] = [{
    bone: "bone", parent: null,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  }];
  let reads: number = 0;
  const vertices: number[] = new Proxy([1, 0], {
    get(target, key, receiver) {
      if (key === "0" || key === "1") ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const back = prepareHumanSkinTurnBack(mesh, bones)(bones, vertices);
  assert.equal(reads, 0);
  const out: number[] = [];
  back(0, [1, 2, 3], out);
  assert.deepEqual(out, [1, 2, 3]);
  const first: number = reads;
  assert.ok(first > 0);
  back(1, [-3, -2, -1], out);
  assert.deepEqual(out, [-3, -2, -1]);
  assert.equal(reads, first);
});
