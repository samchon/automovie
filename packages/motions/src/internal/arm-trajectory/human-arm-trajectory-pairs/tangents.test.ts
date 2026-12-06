import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { tangents } from "./tangents";

const TOLERANCE: number = 1e-12;

describe("tangents", () => {
  const normals: IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: -1 },
    AutoMovieEngineVector3.normalize({ x: 0.9, y: 0.1, z: 0.42 }),
    AutoMovieEngineVector3.normalize({ x: -0.89, y: 0.3, z: 0.2 }),
  ];

  test("spans the plane across each normal with an orthonormal pair", () => {
    for (const n of normals) {
      const [t1, t2] = tangents(n);
      for (const [u, v, expected] of [
        [t1, t1, 1],
        [t2, t2, 1],
        [t1, t2, 0],
        [t1, n, 0],
        [t2, n, 0],
      ] as const)
        assert.ok(Math.abs(AutoMovieEngineVector3.dot(u, v) - expected) < TOLERANCE);
    }
  });

  test("makes a right-handed frame with the normal: t1 × t2 = n", () => {
    for (const n of normals) {
      const [t1, t2] = tangents(n);
      const c = AutoMovieEngineVector3.cross(t1, t2);
      assert.ok(Math.hypot(c.x - n.x, c.y - n.y, c.z - n.z) < TOLERANCE);
    }
  });
});
