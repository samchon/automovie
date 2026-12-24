import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { depthAxes } from "./depthAxes";

describe("depthAxes", () => {
  test("projects a named axis onto the other two in cyclic order", () => {
    assert.deepEqual(depthAxes("y"), [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }]);
  });

  test("builds a right-handed unit frame on any direction of any length", () => {
    for (const axis of [{ x: 0, y: 3, z: 4 }, { x: -1e-6, y: 2e-6, z: 2e-6 }, { x: 0, y: 0, z: -7 }, { x: 5, y: 5, z: 5 }]) {
      const [u, v, depth] = depthAxes(axis);
      const length = Math.hypot(axis.x, axis.y, axis.z);
      for (const key of ["x", "y", "z"] as const) {
        assert.ok(Math.abs(depth[key] - axis[key] / length) <= 1e-15);
        assert.ok(Math.abs(cross(u, v)[key] - depth[key]) <= 1e-15);
      }
      for (const pair of [[u, v], [v, depth], [depth, u]] as const) assert.ok(Math.abs(dot(...pair)) <= 1e-15);
    }
  });
});
