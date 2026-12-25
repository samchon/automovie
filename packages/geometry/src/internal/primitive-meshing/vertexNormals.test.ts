import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vertexNormals } from "./vertexNormals";

const UNUSED = { x: 1, y: 0, z: 0 };

describe("vertexNormals", () => {
  test("gives a flat counter-clockwise quad its face normal at every vertex", () => {
    assert.deepEqual(vertexNormals([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], [0, 1, 2, 0, 2, 3], UNUSED), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  });

  test("weights the faces around a vertex by their areas", () => {
    // Twice-areas 1 (+z) and 3 (-y) at vertex 0.
    const normals: number[] = vertexNormals([0, 0, 0, 1, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 1], [0, 1, 2, 0, 3, 4], UNUSED);
    const length: number = Math.hypot(3, 1);
    assert.ok(Math.abs(normals[1]! + 3 / length) <= 1e-15 && Math.abs(normals[2]! - 1 / length) <= 1e-15);
  });

  test("gives a vertex without a triangle around it the caller's normal", () => {
    const normals: number[] = vertexNormals([0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 5, 5], [0, 1, 2], UNUSED);
    assert.deepEqual(normals.slice(6), [0, 0, 1, 1, 0, 0]);
  });
});
