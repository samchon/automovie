import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("refuses projected areas and extents that overflow", () => {
    assert.throws(() => createMeshDepthSampler(mesh([0, 0, 0, 1e200, 0, 0, 0, 1e200, 0], null), "z"), /triangle arithmetic must remain finite/);
    const apart: number[] = [-1e308, 0, 0, -1e308 + 1e300, 0, 0, -1e308, 1, 0, 1e308, 0, 0, 1e308 + 1e300, 0, 0, 1e308, 1, 0];
    assert.throws(() => createMeshDepthSampler(mesh(apart, null), "z"), /extent must remain finite/);
  });
});
