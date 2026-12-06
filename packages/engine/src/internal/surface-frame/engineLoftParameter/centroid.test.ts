import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { centroid } from "./centroid";

test("is the area centroid of a simple polygon in either winding", () => {
  assert.deepEqual(centroid([[0, 0], [2, 0], [2, 2], [0, 2]]), [1, 1]);
  assert.deepEqual(centroid([[0, 2], [2, 2], [2, 0], [0, 0]]), [1, 1]);
  // A right triangle's centroid is the mean of its corners.
  assert.deepEqual(centroid([[0, 0], [3, 0], [0, 3]]), [1, 1]);
});

test("weights by area, not by vertex count", () => {
  // An L of three unit cells: (0.5,0.5), (1.5,0.5), (0.5,1.5) averaged.
  const [x, z] = centroid([[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]);
  assert.ok(Math.abs(x - 5 / 6) < 1e-15);
  assert.ok(Math.abs(z - 5 / 6) < 1e-15);
});

test("falls back to the vertex mean below a 1e-9 twice-area", () => {
  assert.deepEqual(centroid([[0, 0], [2, 0], [4, 0]]), [2, 0]);
});
