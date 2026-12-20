import assert from "node:assert/strict";
import type { IAutoMovieMesh } from "@automovie/interface";
import { describe, test } from "vitest";

import { modelTangents } from "./modelTangents";

function chart(): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: [0, 0, 1, 0, 0, 1], indices: [0, 1, 2], skin: null,
  };
}

function derive(mesh: IAutoMovieMesh): Float32Array | null {
  return modelTangents({
    positions: new Float32Array(mesh.positions), normals: new Float32Array(mesh.normals!),
    uvs: new Float32Array(mesh.uvs!), indices: mesh.indices,
  }).value;
}

describe("portable tangent frames", (): void => {
  test("mirroring U reverses both the tangent and its handedness", (): void => {
    const mesh: IAutoMovieMesh = chart();
    mesh.uvs![2] = -1;
    const result: Float32Array | null = derive(mesh);
    assert.ok(result);
    assert.equal(result[0], -1);
    assert.equal(result[3], -1);
    assert.equal(result[0]! * result[3]!, 1);
  });

  test("retains a conformal chart rotated 30 degrees around Y", (): void => {
    const mesh: IAutoMovieMesh = chart();
    const cosine: number = Math.sqrt(3) / 2;
    mesh.positions[3] = cosine;
    mesh.positions[5] = -0.5;
    mesh.normals = [-1, 0, 1].flatMap((): number[] => [0.5, 0, cosine]);
    const tangent: Float32Array | null = derive(mesh);
    assert.ok(tangent);
    // Rounding a component in [0.5, 1) to binary32 incurs at most half
    // of its 2^-24 spacing. Check the encoded significand independently.
    assert.ok(Math.abs(tangent[0]! - cosine) <= 1 / 33554432);
    assert.equal(tangent[0], 14529495 / 16777216);
    assert.equal(tangent[1], 0);
    assert.equal(tangent[2], -0.5);
    assert.equal(tangent[3], 1);
  });

  test("rejects singular, stretched and skewed UV charts and a smoothed normal", (): void => {
    const mesh: IAutoMovieMesh = chart();
    for (const uv of [[1, 0, 2, 0], [1, 0, 0, 2], [3, 4, 4, 3]]) {
      mesh.uvs = [0, 0, ...uv];
      assert.equal(derive(mesh), null);
    }
    mesh.uvs = chart().uvs;
    mesh.normals![0] = 0.6;
    mesh.normals![2] = 0.8;
    assert.equal(derive(mesh), null);
  });

  test("requires a split when two incident charts disagree at a shared vertex", (): void => {
    const mesh: IAutoMovieMesh = chart();
    mesh.positions.push(-1, 0, 0, 0, -1, 0);
    mesh.normals!.push(0, 0, 1, 0, 0, 1);
    mesh.uvs!.push(1, 0, 0, 1);
    mesh.indices!.push(0, 3, 4);
    assert.equal(derive(mesh), null);
    mesh.positions.push(0, 0, 0);
    mesh.normals!.push(0, 0, 1);
    mesh.uvs!.push(0, 0);
    mesh.indices![3] = 5;
    const tangent: Float32Array | null = derive(mesh);
    assert.ok(tangent);
    assert.equal(tangent[0], 1);
    assert.equal(tangent[20], -1);
  });
});
