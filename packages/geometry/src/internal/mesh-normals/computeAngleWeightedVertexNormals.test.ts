import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { computeAngleWeightedVertexNormals } from "./computeAngleWeightedVertexNormals";

describe("computeAngleWeightedVertexNormals", () => {
  test("computes exact corner normal for three orthogonal 90-degree faces", () => {
    // Vertex 0 at origin shared by 3 right triangles on XY (+Z), YZ (+X), ZX (+Y).
    const vertices = new Float64Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      0, 0, 1,
    ]);
    const triangles = new Int32Array([
      0, 1, 2, // +Z normal, 90 deg at v0
      0, 2, 3, // +X normal, 90 deg at v0
      0, 3, 1, // +Y normal, 90 deg at v0
    ]);
    const { normals, degenerateVertexCount } = computeAngleWeightedVertexNormals({
      vertices,
      triangles,
    });
    assert.equal(degenerateVertexCount, 0);
    const invSqrt3: number = 1 / Math.sqrt(3);
    assert.ok(Math.abs(normals[0]! - invSqrt3) <= 1e-12);
    assert.ok(Math.abs(normals[1]! - invSqrt3) <= 1e-12);
    assert.ok(Math.abs(normals[2]! - invSqrt3) <= 1e-12);
  });

  test("gives the same normals at any size and none where two faces cancel", () => {
    const shape: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    const read = (size: number, triangles: number[]) =>
      computeAngleWeightedVertexNormals({
        vertices: new Float64Array(shape.map((value) => value * size)),
        triangles: new Int32Array(triangles),
      });
    const faces: number[] = [0, 1, 2, 0, 2, 3, 0, 3, 1];
    for (const power of [-60, 40])
      assert.deepEqual(read(2 ** power, faces).normals, read(1, faces).normals);
    assert.equal(read(1, [0, 1, 2, 0, 2, 1]).degenerateVertexCount, 4);
  });

  test("retains exact weighting on acute sliver triangles and counts isolated vertices", () => {
    // Two planar triangles meeting at vertex 0 with normals +Z and +Y,
    // where the +Z triangle has an acute 1e-5 rad sliver angle at vertex 0
    // and the +Y triangle has a pi/2 angle at vertex 0.
    const alpha: number = 1e-5;
    const vertices = new Float64Array([
      0, 0, 0,                           // v0 (shared)
      1, 0, 0,                           // v1
      Math.cos(alpha), Math.sin(alpha), 0, // v2 (sliver on XY, +Z normal)
      0, 0, -1,                          // v3 (right triangle on XZ, +Y normal)
      5, 5, 5,                           // v4 (isolated)
    ]);
    const triangles = new Int32Array([
      0, 1, 2, // +Z normal, corner angle = alpha
      0, 1, 3, // +Y normal, corner angle = pi / 2
    ]);
    const { normals, degenerateVertexCount } = computeAngleWeightedVertexNormals({
      vertices,
      triangles,
    });
    assert.equal(degenerateVertexCount, 1);
    const expectedLen: number = Math.hypot(Math.PI / 2, alpha);
    const expectedY: number = (Math.PI / 2) / expectedLen;
    const expectedZ: number = alpha / expectedLen;
    assert.ok(Math.abs(normals[0]!) <= 1e-12);
    assert.ok(Math.abs(normals[1]! - expectedY) <= 1e-12);
    assert.ok(Math.abs(normals[2]! - expectedZ) <= 1e-12);
    // Isolated vertex v4 stays [0, 0, 0].
    assert.deepEqual([normals[12], normals[13], normals[14]], [0, 0, 0]);
  });

  test("computes only two smaller corner angles per triangle via PI - a_min1 - a_min2", () => {
    // 10 triangles sharing vertices: old code ran 3 asinBinary64 + 3 hypotBinary64 per triangle (~100 Math.sqrt);
    // computing only the 2 smaller corner angles cuts to <= 82 Math.sqrt calls.
    const verts: number[] = [0, 0, 0];
    const tris: number[] = [];
    for (let i: number = 0; i < 10; ++i) {
      const a: number = (2 * Math.PI * i) / 10;
      verts.push(Math.cos(a), Math.sin(a), 0.1 * (i % 3));
      tris.push(0, i + 1, ((i + 1) % 10) + 1);
    }
    const vertices: Float64Array = Float64Array.from(verts);
    const triangles: Int32Array = Int32Array.from(tris);
    const origSqrt: (x: number) => number = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    };
    let result: ReturnType<typeof computeAngleWeightedVertexNormals>;
    try {
      result = computeAngleWeightedVertexNormals({ vertices, triangles });
    } finally {
      Math.sqrt = origSqrt;
    }
    assert.equal(result.degenerateVertexCount, 0);
    assert.ok(result.normals[2]! > 0.9);
    assert.ok(sqrtCalls <= 85, `expected <= 85 Math.sqrt calls for 10 triangles, got ${sqrtCalls}`);
  });
});
