import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createMeshDepthSampler } from "./createMeshDepthSampler";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });

describe("createMeshDepthSampler", () => {
  test("spans a cube from its near to its far face along each axis, skipping edge-on faces", () => {
    for (const axis of ["x", "y", "z"] as const)
      assert.deepEqual(createMeshDepthSampler(mesh(CUBE, CUBE_INDICES), axis)(0.5, 0.25), { minimum: 0, maximum: 1 });
  });

  test("interpolates a slanted plane linearly", () => {
    // Depth z = u + 2 v through (0, 0, 0), (1, 0, 1) and (0, 1, 2).
    const sample = createMeshDepthSampler(mesh([0, 0, 0, 1, 0, 1, 0, 1, 2], null), "z");
    assert.deepEqual(sample(0.25, 0.25), { minimum: 0.75, maximum: 0.75 });
    assert.deepEqual(sample(0, 0), { minimum: 0, maximum: 0 });
  });

  test("returns null outside the projected extent and where no triangle covers the point", () => {
    const sample = createMeshDepthSampler(mesh([0, 0, 0, 1, 0, 1, 0, 1, 2], null), "z");
    assert.equal(sample(-0.5, 0.5), null);
    assert.equal(sample(0.9, 0.9), null);
    assert.equal(createMeshDepthSampler(mesh(CUBE, []), "z")(0, 0), null);
  });

  test("spans two stacked sheets by their least and greatest depth and samples a snapshot of the mesh", () => {
    // Sheets z = u + 2 v and z = 4 + 2 v + u over the same unit corner, meeting
    // the sampled diagonal's end (1, 1) at neither.
    const stacked = mesh([0, 0, 0, 1, 0, 1, 0, 1, 2, 0, 0, 4, 0, 1, 6, 1, 0, 5], [0, 1, 2, 3, 4, 5]);
    const sample = createMeshDepthSampler(stacked, "z");
    assert.deepEqual([sample(0.25, 0.25), sample(0.5, 0.5), sample(1, 1)], [{ minimum: 0.75, maximum: 4.75 }, { minimum: 1.5, maximum: 5.5 }, null]);
    stacked.positions.fill(1234);
    assert.deepEqual(sample(0.25, 0.25), { minimum: 0.75, maximum: 4.75 });
  });

  test("skips an edge-on triangle and keeps the largest finite depth", () => {
    assert.equal(createMeshDepthSampler(mesh([0, 0, 0, 1, 0, 1, 2, 0, 0], null), "z")(0.5, 0), null);
    const M: number = Number.MAX_VALUE;
    assert.deepEqual(createMeshDepthSampler(mesh([0, 0, M, 1, 0, M, 0, 1, M], null), "z")(0.5, 0.5), { minimum: M, maximum: M });
  });

  test("refuses projected areas and extents that overflow", () => {
    assert.throws(() => createMeshDepthSampler(mesh([0, 0, 0, 1e200, 0, 0, 0, 1e200, 0], null), "z"), /triangle arithmetic must remain finite/);
    const apart: number[] = [-1e308, 0, 0, -1e308 + 1e300, 0, 0, -1e308, 1, 0, 1e308, 0, 0, 1e308 + 1e300, 0, 0, 1e308, 1, 0];
    assert.throws(() => createMeshDepthSampler(mesh(apart, null), "z"), /extent must remain finite/);
  });
});
