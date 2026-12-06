import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vertexNormals } from "./vertexNormals";

describe("vertexNormals", () => {
  test("gives a flat counter-clockwise quad its face normal at every vertex", () => {
    assert.deepEqual(vertexNormals([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], [0, 1, 2, 0, 2, 3]), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  });

  test("weights the faces around a vertex by their areas", () => {
    // Twice-areas 1 (+z) and 3 (-y) at vertex 0.
    const normals: number[] = vertexNormals([0, 0, 0, 1, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 1], [0, 1, 2, 0, 3, 4]);
    const length: number = Math.hypot(3, 1);
    assert.ok(Math.abs(normals[1]! + 3 / length) <= 1e-15 && Math.abs(normals[2]! - 1 / length) <= 1e-15);
  });
});
