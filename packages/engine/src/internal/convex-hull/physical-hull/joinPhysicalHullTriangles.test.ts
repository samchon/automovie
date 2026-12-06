import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createPhysicalHullTriangle } from "./createPhysicalHullTriangle";
import { joinPhysicalHullTriangles } from "./joinPhysicalHullTriangles";

describe("joinPhysicalHullTriangles", () => {
  test("links both triangles across the named edges", () => {
    const points = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ];
    const a = createPhysicalHullTriangle(points, 0, 1, 2);
    const b = createPhysicalHullTriangle(points, 2, 1, 0);
    joinPhysicalHullTriangles(a, 1, b, 2);
    assert.equal(a.neighbours[1], b);
    assert.equal(a.sides[1], 2);
    assert.equal(b.neighbours[2], a);
    assert.equal(b.sides[2], 1);
    assert.deepEqual([a.neighbours[0], a.neighbours[2], b.neighbours[0], b.neighbours[1]], [null, null, null, null]);
  });
});
