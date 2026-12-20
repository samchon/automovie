import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readRotationVectorExponential } from "./readRotationVectorExponential";

const length = AutoMovieGeometryVector3.length;
const rotationVectorLog = AutoMovieGeometryRotationOperations.rotationVectorLog;

function close(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

describe("rotationVectorLog", () => {
  test("reads a quarter turn about +X as π/2 along +X", () => {
    const half: number = Math.PI / 4;
    const q: IAutoMovieQuaternion = { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
    const v = rotationVectorLog(q);
    close(v.x, Math.PI / 2);
    close(v.y, 0);
    close(v.z, 0);
  });

  test("reads the same vector from either quaternion sign", () => {
    const q: IAutoMovieQuaternion = { x: 0.1, y: -0.3, z: 0.2, w: Math.sqrt(1 - 0.14) };
    const negated: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    const a = rotationVectorLog(q);
    const b = rotationVectorLog(negated);
    close(a.x, b.x);
    close(a.y, b.y);
    close(a.z, b.z);
  });

  test("keeps the shortest arc: a 3/4 turn reads as a quarter turn the other way", () => {
    const half: number = (3 * Math.PI) / 4;
    const v = rotationVectorLog({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) });
    close(v.y, -Math.PI / 2);
  });

  test("is inverted by the exponential on the short arc", () => {
    for (const q of [
      { x: 0.48, y: -0.6, z: 0, w: 0.64 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
    ]) {
      const vector = rotationVectorLog(q);
      const back: IAutoMovieQuaternion = readRotationVectorExponential(vector, length(vector));
      for (const axis of ["x", "y", "z", "w"] as const)
        close(back[axis], q[axis], 1e-15);
    }
  });

  test("uses the first-order limit 2·xyz at the identity", () => {
    const v = rotationVectorLog({ x: 1e-14, y: 0, z: 0, w: 1 });
    assert.equal(v.x, 2e-14);
    assert.deepEqual(rotationVectorLog({ x: 0, y: 0, z: 0, w: 1 }), { x: 0, y: 0, z: 0 });
  });
});
