import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITriangle } from "./ITriangle";
import { compareTriangles } from "./compareTriangles";

function triangle(offset: number, nx: number, nz: number, lift: number): ITriangle {
  return {
    offset,
    normal: { x: nx, y: 0, z: nz },
    vertices: [
      { x: 0, y: lift, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ],
  };
}

describe("compareTriangles", () => {
  test("orders by plane offset first", () => {
    assert.ok(compareTriangles(triangle(1, 9, 9, 9), triangle(2, 0, 0, 0)) < 0);
  });

  test("breaks an offset tie by the normal's x, then its z", () => {
    assert.ok(compareTriangles(triangle(1, 0, 9, 0), triangle(1, 1, 0, 0)) < 0);
    assert.ok(compareTriangles(triangle(1, 1, 2, 0), triangle(1, 1, 1, 0)) > 0);
  });

  test("breaks a plane tie by vertex coordinates and is 0 for equal triangles", () => {
    assert.ok(compareTriangles(triangle(1, 1, 1, 0.5), triangle(1, 1, 1, 0.25)) > 0);
    assert.equal(compareTriangles(triangle(1, 1, 1, 0), triangle(1, 1, 1, 0)), 0);
  });
});
