import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { meshOf } from "./meshOf";

describe("meshOf", (): void => {
  test("builds an unskinned mesh with computed face-accumulated normals and optional UVs", (): void => {
    // Counterclockwise triangle in XY plane -> outward normal +Z (0, 0, 1) at all three vertices.
    const mesh = meshOf(
      [0, 0, 0, 1, 0, 0, 0, 1, 0],
      [0, 1, 2],
      [0, 0, 1, 0, 0, 1],
    );
    assert.equal(mesh.skin, null);
    assert.deepEqual(mesh.uvs, [0, 0, 1, 0, 0, 1]);
    assert.deepEqual(mesh.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  });
});
