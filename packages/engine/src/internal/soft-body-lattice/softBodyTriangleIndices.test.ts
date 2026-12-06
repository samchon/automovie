import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyTriangleIndices } from "./softBodyTriangleIndices";

test("splits each quad of a 3 x 2 lattice into two triangles in row order", () => {
  // Particles 0 1 2 over 3 4 5.
  assert.deepEqual(softBodyTriangleIndices(3, 2), [
    0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5,
  ]);
});

test("covers no quad of a one-wide lattice", () => {
  assert.deepEqual(softBodyTriangleIndices(4, 1), []);
  assert.deepEqual(softBodyTriangleIndices(1, 4), []);
});
