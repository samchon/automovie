import { AutoMovieEngineQuaternion } from "@automovie/engine";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { between } from "./between";

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(a[key] - b[key]) <= 1e-12);
}

describe("between", () => {
  test("carries the first direction onto the second, whatever their lengths", () => {
    const from: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
    const to: IAutoMovieVector3 = { x: 0, y: 0.5, z: 0.5 };
    const q = between(from, to);
    close(AutoMovieEngineQuaternion.rotateVector(q, { x: 1, y: 0, z: 0 }), { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 });
  });

  test("turns by the angle between them about their common normal", () => {
    // +X onto +Y is a quarter turn about +Z: (0, 0, sin 45, cos 45).
    const q = between({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(q.z - Math.SQRT1_2) <= 1e-15);
    assert.ok(Math.abs(q.w - Math.SQRT1_2) <= 1e-15);
  });

  test("leaves parallel directions unturned", () => {
    assert.deepEqual(between({ x: 0, y: 3, z: 0 }, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 0, w: 1 });
  });
});
