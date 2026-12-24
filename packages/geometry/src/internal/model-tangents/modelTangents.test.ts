import assert from "node:assert/strict";
import type { IAutoMovieMesh } from "@automovie/interface";
import { describe, test } from "vitest";

import { modelTangents } from "./modelTangents";

function chart(): IAutoMovieMesh & Record<"positions" | "normals" | "uvs" | "indices", number[]> {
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

  test("follows the first texture coordinate on stretched and skewed charts", (): void => {
    const mesh: IAutoMovieMesh = chart();
    // p = (x, y) with u = a x + b y, v = c x + d y: u grows along (d, -c).
    for (const [a, c, b, d] of [[1, 0, 0, 2], [3, 4, 4, 3], [2, 1, -1, 1]] as const) {
      mesh.uvs = [0, 0, a, c, b, d];
      const tangent: Float32Array | null = derive(mesh);
      assert.ok(tangent);
      const turn: number = Math.sign(a * d - b * c);
      const size: number = turn * Math.hypot(c, d);
      assert.ok(Math.abs(tangent[0]! - d / size) < 2 ** -23);
      assert.ok(Math.abs(tangent[1]! + c / size) < 2 ** -23);
      assert.equal(tangent[3], turn);
    }
  });

  test("lies in the plane of a smoothed normal", (): void => {
    const mesh: IAutoMovieMesh = chart();
    mesh.normals![0] = 0.6;
    mesh.normals![2] = 0.8;
    const tangent: Float32Array | null = derive(mesh);
    assert.ok(tangent);
    assert.ok(Math.abs(tangent[0]! - 0.8) < 2 ** -23);
    assert.ok(Math.abs(tangent[2]! + 0.6) < 2 ** -23);
  });

  test("weighs the triangles about a point by their angle", (): void => {
    // Two triangles of 90 and 45 degrees share an edge; in the second the
    // texture is turned by a shear, so its direction differs.
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: [0, 0, 1, 0, 0, 1, -1, 0], indices: [0, 1, 2, 0, 2, 3], skin: null,
    };
    const tangent: Float32Array | null = derive(mesh);
    assert.ok(tangent);
    // The second triangle has u = x, v = x + y, whose u grows along (1, -1).
    const x: number = Math.PI / 2 + Math.PI / 4 / Math.SQRT2;
    const y: number = -Math.PI / 4 / Math.SQRT2;
    assert.ok(Math.abs(tangent[0]! - x / Math.hypot(x, y)) < 2 ** -23);
    assert.ok(Math.abs(tangent[1]! - y / Math.hypot(x, y)) < 2 ** -23);
    assert.equal(tangent[3], 1);
  });

  test("a triangle without texture area takes its neighbour's frame", (): void => {
    const mesh: ReturnType<typeof chart> = chart();
    mesh.positions.push(-1, 0, 0);
    mesh.normals.push(0, 0, 1);
    mesh.uvs.push(0, 0.5);
    mesh.indices.push(0, 2, 3);
    const tangent: Float32Array | null = derive(mesh);
    assert.ok(tangent);
    assert.deepEqual([...tangent.subarray(0, 4)], [1, 0, 0, 1]);
    assert.deepEqual([...tangent.subarray(8, 12)], [1, 0, 0, 1]);
    // Alone at its far corner it has no direction, only a unit frame.
    assert.equal(Math.hypot(...tangent.subarray(12, 15)), 1);
  });

  test("requires a split when two incident charts disagree at a shared vertex", (): void => {
    const mesh: ReturnType<typeof chart> = chart();
    mesh.positions.push(-1, 0, 0, 0, -1, 0);
    mesh.normals.push(0, 0, 1, 0, 0, 1);
    mesh.uvs.push(1, 0, 0, 1);
    mesh.indices.push(0, 3, 4);
    assert.equal(derive(mesh), null);
    mesh.positions.push(0, 0, 0);
    mesh.normals.push(0, 0, 1);
    mesh.uvs.push(0, 0);
    mesh.indices[3] = 5;
    const tangent: Float32Array | null = derive(mesh);
    assert.ok(tangent);
    assert.equal(tangent[0], 1);
    assert.equal(tangent[20], -1);
  });
});
