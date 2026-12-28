import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { computeContourNormals64 } from "./computeContourNormals64";

describe("computeContourNormals64", () => {
  test("normalizes the area vector of a counter-clockwise face at each corner", () => {
    assert.deepEqual(
      computeContourNormals64(
        [
          [0, 0, 0],
          [2, 0, 0],
          [0, 3, 0],
          [9, 9, 9],
        ],
        [[0, 1, 2]],
      ),
      [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    );
  });

  test("weights faces by area before normalizing", () => {
    // Two faces at the shared vertex 0: area vectors (0, 0, 4) and (0, -8, 0)
    // sum to (0, -8, 4), whose unit is (0, -2, 1) / sqrt 5.
    const normals = computeContourNormals64(
      [
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
        [0, 0, 4],
      ],
      [
        [0, 1, 2],
        [0, 1, 3],
      ],
    );
    const root: number = Math.sqrt(5);
    assert.ok(Math.abs(normals[1]! + 2 / root) < 1e-15);
    assert.ok(Math.abs(normals[2]! - 1 / root) < 1e-15);
  });

  test("keeps a zero vector where opposite faces cancel", () => {
    const normals = computeContourNormals64(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        [0, 1, 2],
        [0, 2, 1],
      ],
    );
    assert.deepEqual(normals, [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  test("reads each triangle corner once without duplicate base-vertex fetches or tuple allocations (NM79)", () => {
    const rawVertices: [number, number, number][] = Array.from(
      { length: 24 },
      (_: unknown, i: number) => [i, (i % 3) * 2, Math.floor(i / 3)],
    );
    const triangles: [number, number, number][] = Array.from(
      { length: 60 },
      (_: unknown, i: number) => [i % 20, (i + 1) % 20, (i + 2) % 20],
    );
    let vertexReads: number = 0;
    const vertices = new Proxy(rawVertices, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) vertexReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const normals = computeContourNormals64(vertices, triangles);
    assert.equal(normals.length, rawVertices.length * 3);
    // 3 corner reads per triangle = 180 (vs 4*60 + 24 = 264 before).
    assert.ok(
      vertexReads <= 3 * triangles.length,
      `expected <= ${3 * triangles.length} vertex reads, got ${vertexReads}`,
    );
  });
});
