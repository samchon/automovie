import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { readLeggedArticulationExp } from "./readLeggedArticulationExp";
import { readLeggedArticulationLog } from "./readLeggedArticulationLog";

describe("readLeggedArticulationExp", () => {
  test("turns the zero vector into the identity", () => {
    assert.deepEqual(readLeggedArticulationExp({ x: 0, y: 0, z: 0 }), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("gives a half-angle quaternion about the vector's direction", () => {
    // A quarter turn about +Y: (0, sin 45deg, 0, cos 45deg).
    const q = readLeggedArticulationExp({ x: 0, y: Math.PI / 2, z: 0 });
    assert.ok(Math.abs(q.y - Math.SQRT1_2) <= 1e-15);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= 1e-15);
    assert.equal(q.x, 0);
    assert.equal(q.z, 0);
  });

  test("returns the rotation vector through its logarithm", () => {
    const vectors: IAutoMovieVector3[] = [
      { x: 0.3, y: -0.2, z: 0.1 },
      { x: 0, y: 0, z: 3 },
      { x: -1, y: 1.5, z: 0.25 },
    ];
    for (const v of vectors) {
      const back = readLeggedArticulationLog(readLeggedArticulationExp(v));
      for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(back[key] - v[key]) <= 1e-12);
    }
  });
});
