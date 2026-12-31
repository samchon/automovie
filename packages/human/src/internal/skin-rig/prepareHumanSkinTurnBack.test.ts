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

test("a half turn loses only the blended directions and does not contaminate the next shift", () => {
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0], indices: null, normals: null, uvs: null,
    skin: {
      joints: ["still", "turned"], method: "linear",
      boneIndices: [0, 1, 0, 0, 1, 0, 0, 0],
      weights: [0.5, 0.5, 0, 0, 1, 0, 0, 0],
    },
  };
  const rest: IAutoMovieResolvedBone[] = mesh.skin!.joints.map((bone) => ({
    bone, parent: null, worldPosition: { x: 0, y: 0, z: 0 },
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  }));
  const half = { x: 0, y: 0, z: 1, w: 0 };
  const posed = [rest[0]!, { ...rest[1]!, localRotation: half, worldRotation: half }];
  const misses: number[][] = [];
  const read = prepareHumanSkinTurnBack(mesh, rest, (v, share) => misses.push([v, share]));
  const back = read(posed, [1, 0]);
  const out: number[] = [];
  // The rigid row turns x and y over, leaving z alone.
  back(1, [3, 4, 5], out);
  assert.deepEqual(out, [-3, -4, 5]);
  assert.deepEqual(misses, []);
  // Half of each opposing direction cancels. No rest change recovers it.
  back(0, [3, 4, 0], out);
  assert.deepEqual(out, [0, 0, 0]);
  assert.equal(misses[0]![0], 0);
  assert.ok(Math.abs(misses[0]![1]! - 1) < 1e-12);
  back(0, [0, 0, 1], out);
  assert.ok(out[2]! > 0 && out[2]! <= 1);
  assert.ok(Math.abs(1 - out[2]! - misses[1]![1]!) < 1e-12);
  back(0, [0, 0, 0], out);
  assert.deepEqual(out, [0, 0, 0]);
  assert.equal(misses.length, 2);
  read(rest, [0])(0, [1, -2, 3], out);
  assert.deepEqual(out, [1, -2, 3]);
  assert.equal(misses.length, 2);
  assert.throws(() => back(2, [1, 0, 0], out), /vertex 2/u);
});
