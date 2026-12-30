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

  test("reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity", (): void => {
    const origSqrt = Math.sqrt;
    let sqrtCalls: number = 0;
    const countSqrt = <T>(fn: () => T): { value: T; calls: number } => {
      sqrtCalls = 0;
      try {
        Math.sqrt = (x: number): number => {
          ++sqrtCalls;
          return origSqrt(x);
        };
        return { value: fn(), calls: sqrtCalls };
      } finally {
        Math.sqrt = origSqrt;
      }
    };

    const up: AutoMovieVector3Tuple = [3, 4, 12];
    const tangent: AutoMovieVector3Tuple = [1, 0, 0];
    const dir: AutoMovieVector3Tuple = [0, 3, 4];

    const projCold = countSqrt(() => AutoMovieGeometryAxisDirection.project(up, tangent));
    const projReused = countSqrt(() => AutoMovieGeometryAxisDirection.project(up, tangent, 13));
    assert.deepEqual(projReused.value, projCold.value);
    assert.ok(projReused.calls < projCold.calls);

    for (const size of [Number.MAX_VALUE, Number.MIN_VALUE]) {
      const extreme: AutoMovieVector3Tuple = [0, size, 0];
      const direct = countSqrt(() => AutoMovieGeometryAxisDirection.project(extreme, tangent));
      const given = countSqrt(() => AutoMovieGeometryAxisDirection.project(extreme, tangent, size));
      assert.deepEqual(given.value, direct.value);
      assert.deepEqual(given.value, { vector: [0, 1, 0], targetNorm: 1, normalNorm: 1 });
      // Both scaled norms are needed. Only the subnormal branch tries the raw normal.
      assert.equal(given.calls, size === Number.MIN_VALUE ? 3 : 2);
      assert.equal(direct.calls, given.calls + 1);
    }

    const unitCold = countSqrt(() => AutoMovieGeometryAxisDirection.unit(dir));
    const unitReused = countSqrt(() => AutoMovieGeometryAxisDirection.unit(dir, 5));
    assert.deepEqual(unitReused.value, unitCold.value);
    assert.equal(unitReused.calls, 0);
    assert.ok(unitCold.calls >= 1);

    const reflCold = countSqrt(() => AutoMovieGeometryAxisDirection.reflect(tangent, dir));
    const reflReused = countSqrt(() => AutoMovieGeometryAxisDirection.reflect(tangent, dir, 25));
    assert.deepEqual(reflReused.value, reflCold.value);
    assert.equal(reflReused.calls, 0);
    // The squared norm reads each component twice. The remaining reads
    // belong to the magnitude guard, projection and scaling.
    let reads = 0;
    const measured = new Proxy(dir, {
      get(target, key) {
        if (key === "0" || key === "1" || key === "2") ++reads;
        return Reflect.get(target, key);
      },
    });
    for (const count of [8, 16]) {
      reads = 0;
      for (let i = 0; i < count; ++i) AutoMovieGeometryAxisDirection.reflect(tangent, measured);
      const cold = reads;
      reads = 0;
      for (let i = 0; i < count; ++i) AutoMovieGeometryAxisDirection.reflect(tangent, measured, 25);
      assert.equal(cold - reads, 6 * count);
      assert.equal(reads, 9 * count);
    }

    // Edit-then-undo parity across project, reflect, and unit.
    const editedProj = AutoMovieGeometryAxisDirection.project([6, 4, 12], tangent, Math.hypot(6, 4, 12));
    assert.notDeepEqual(editedProj, projReused.value);
    assert.deepEqual(AutoMovieGeometryAxisDirection.project(up, tangent, 13), projReused.value);
    assert.deepEqual(AutoMovieGeometryAxisDirection.unit(dir, 5), unitReused.value);
    assert.deepEqual(AutoMovieGeometryAxisDirection.reflect(tangent, dir, 25), reflReused.value);
  });
});
