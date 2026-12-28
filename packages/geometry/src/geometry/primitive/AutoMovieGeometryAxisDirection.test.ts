import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryAxisDirection } from "./AutoMovieGeometryAxisDirection";

describe("AutoMovieGeometryAxisDirection", (): void => {
  test("projects, normalizes and reflects directions across subnormal, ordinary and extreme scales", (): void => {
    const tangents: readonly AutoMovieVector3Tuple[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    for (const scale of [1e-315, 1e-2, 1, 1e2, 1e307]) {
      for (const tangent of tangents) {
        const up: AutoMovieVector3Tuple = [
          (tangent[0] === 0 ? 3 : 1) * scale,
          (tangent[1] === 0 ? 4 : 1) * scale,
          (tangent[2] === 0 ? 0 : 1) * scale,
        ];
        const proj = AutoMovieGeometryAxisDirection.project(up, tangent);
        assert.ok(proj.normalNorm > 0);
        const u = AutoMovieGeometryAxisDirection.unit(proj.vector, proj.normalNorm);
        const lenSq: number = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
        const dotT: number = u[0] * tangent[0] + u[1] * tangent[1] + u[2] * tangent[2];
        assert.ok(Math.abs(lenSq - 1) <= 1e-12);
        assert.ok(Math.abs(dotT) <= 1e-12);

        // Reflect tangent across scaled direction (Householder reflection is involutive).
        const dir: AutoMovieVector3Tuple = [
          (tangent[0] + 0.5) * scale,
          (tangent[1] - 0.25) * scale,
          (tangent[2] + 0.75) * scale,
        ];
        const once = AutoMovieGeometryAxisDirection.reflect(tangent, dir);
        const dot = (vector: AutoMovieVector3Tuple): number =>
          dir[0] / scale * vector[0] + dir[1] / scale * vector[1] + dir[2] / scale * vector[2];
        assert.ok(Math.abs(dot(once) + dot(tangent)) <= 1e-12);
        const twice = AutoMovieGeometryAxisDirection.reflect(once, dir);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(twice[k]! - tangent[k]!) <= 1e-12);
      }
    }

    // Zero inputs are preserved unchanged for caller admission.
    assert.deepEqual(AutoMovieGeometryAxisDirection.unit([0, 0, 0], 0), [0, 0, 0]);
    assert.deepEqual(AutoMovieGeometryAxisDirection.reflect([1, 0, 0], [0, 0, 0], 0), [1, 0, 0]);
    const zeroProj = AutoMovieGeometryAxisDirection.project([0, 0, 0], [1, 0, 0]);
    assert.equal(zeroProj.normalNorm, 0);
  });
});
