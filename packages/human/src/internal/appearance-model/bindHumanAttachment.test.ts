import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { bindHumanAttachment } from "./bindHumanAttachment";

test("a root reads only its skin rows and restores them between independent shapes", () => {
  for (const n of [32, 64]) {
    let reads = 0;
    let writes = 0;
    const body = new Array<number>(3 * n).fill(0);
    for (let i = 0; i < body.length; ++i)
      Object.defineProperty(body, i, { get() { ++reads; return i / 16; } });
    const source: IAutoMovieMesh = {
      positions: body, indices: [0, 1, 2], normals: null, uvs: null,
      skin: { joints: ["head"], influences: 1, boneIndices: new Uint16Array(n), weights: new Float32Array(n).fill(1) },
      targets: [
        { name: "up", indices: [1], positions: [0, 0.25, 0], normals: null },
        { name: "away", indices: [n - 1], positions: [1, 0, 0], normals: null },
        { name: "out", indices: [2], positions: [0.25, 0, 0], normals: null },
      ],
    };
    const positions = new Float32Array(9);
    const normals = new Float32Array(9);
    const { mesh, lost, dropped } = bindHumanAttachment(source, {
      vertices: [1, 2, 1],
      roots: [{ count: 3, shares: [[1, 0.5], [2, 0.5]] }],
      indices: [0, 1, 2], uvs: new Float32Array(6), draw: { positions, normals },
      write(points) {
        ++writes;
        assert.equal(points.length, 3 * n);
        for (let i = 0; i < 9; i += 3) {
          positions.set([points[6]! + i / 16, points[4]!, i === 6 ? 1 : 0], i);
          normals.set([0, 1, 0], i);
        }
      },
    });
    assert.equal(reads, 6);
    assert.equal(writes, 3);
    assert.deepEqual(lost, []);
    assert.equal(dropped, 0);
    assert.deepEqual([...mesh.skin!.weights], [1, 1, 1]);
    assert.deepEqual(mesh.targets!.map(({ name, positions: offsets }) => [name, ...offsets]), [
      ["up", 0, 0.25, 0, 0, 0.25, 0, 0, 0.25, 0],
      ["out", 0.25, 0, 0, 0.25, 0, 0, 0.25, 0, 0],
    ]);
  }
});

test("a collapsed root records each lost key once in target order", () => {
  const rest: IAutoMovieResolvedBone[] = ["head", "jaw"].map((bone) => ({
    bone, worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 }, localRotation: { x: 0, y: 0, z: 0, w: 1 },
  }));
  const turned = [rest[0]!, { ...rest[1]!, worldRotation: { x: 0, y: 0, z: 1, w: 0 } }];
  const bodyMesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2],
    skin: { method: "linear", influences: 2, joints: ["head", "jaw"],
      boneIndices: [0, 1, 0, 1, 0, 1], weights: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5] },
    targets: ["a", "b"].map((name) => ({ name, indices: [0], positions: [0, 0, 1], normals: null })),
  };
  const positions = new Float32Array(9);
  const normals = new Float32Array(9);
  const result = bindHumanAttachment(bodyMesh, {
    vertices: [0, 1, 2], roots: [{ count: 3, shares: [[0, 1]] }],
    indices: [0, 1, 2], uvs: new Float32Array(6), draw: { positions, normals },
    write(points) {
      positions.set(points);
      normals.set([0, 0, 1, 0, 0, 1, 0, 0, 1]);
    },
  }, {
    skin: {
      ...AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, { contact: false })),
      bodyMesh, restBones: rest,
    },
    sampled: new Map([["b", { bones: turned, weights: [0, 1] }], ["a", { bones: turned, weights: [1, 0] }]]),
    lost: ["prior"],
  });
  assert.deepEqual(result.lost, ["prior", "a", "b"]);
  assert.equal(result.mesh.targets, undefined);
});
