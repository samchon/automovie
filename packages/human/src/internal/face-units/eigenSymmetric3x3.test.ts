import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSingularDecomposition } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { eigenSymmetric3x3 } from "./eigenSymmetric3x3";

/** Build a symmetric 3x3 matrix Q * diag(l0, l1, l2) * Q^T from an orthonormal basis. */
function symmetricFromBasis(
  q: readonly (readonly [number, number, number])[],
  l0: number,
  l1: number,
  l2: number,
): [number, number, number, number, number, number] {
  const ls: readonly [number, number, number] = [l0, l1, l2];
  const entry = (r: number, c: number): number =>
    ls[0] * q[0]![r]! * q[0]![c]! +
    ls[1] * q[1]![r]! * q[1]![c]! +
    ls[2] * q[2]![r]! * q[2]![c]!;
  return [
    entry(0, 0),
    entry(0, 1),
    entry(0, 2),
    entry(1, 1),
    entry(1, 2),
    entry(2, 2),
  ];
}

// Orthonormal basis from Pythagorean triples (3, 4, 5) and (5, 12, 13).
const BASIS: readonly (readonly [number, number, number])[] = [
  [3 / 5, 0, 4 / 5],
  [(-4 / 5) * (5 / 13), 12 / 13, (3 / 5) * (5 / 13)],
  [(-4 / 5) * (12 / 13), -5 / 13, (3 / 5) * (12 / 13)],
];

describe("eigenSymmetric3x3", (): void => {
  test("recovers analytical eigenvalues, orthonormal eigenvectors and pinned signs across spectra", (): void => {
    const values: Float64Array = new Float64Array(3);
    const vectors: Float64Array = new Float64Array(9);
    const cases: readonly [number, number, number][] = [
      [5, 2, 0.25],
      [1e-10, 3e-11, 1e-12],
      [1e10, 4e9, 0],
      [3, 3, 0.5],
      [0, 0, 0],
    ];
    for (const [l0, l1, l2] of cases) {
      const [m00, m01, m02, m11, m12, m22] = symmetricFromBasis(
        BASIS,
        l0,
        l1,
        l2,
      );
      eigenSymmetric3x3(m00, m01, m02, m11, m12, m22, values, vectors, true);
      const scale: number = Math.max(1, l0);
      assert.ok(Math.abs(values[0]! - l0) <= 1e-13 * scale);
      assert.ok(Math.abs(values[1]! - l1) <= 1e-13 * scale);
      assert.ok(Math.abs(values[2]! - l2) <= 1e-13 * scale);
      // Verify V^T V = I, A v_k = l_k v_k, and largest-magnitude component >= 0.
      for (let k: number = 0; k < 3; ++k) {
        const vx: number = vectors[3 * k]!;
        const vy: number = vectors[3 * k + 1]!;
        const vz: number = vectors[3 * k + 2]!;
        const norm: number = Math.hypot(vx, vy, vz);
        assert.ok(Math.abs(norm - 1) <= 1e-14);
        const ax: number = Math.abs(vx);
        const ay: number = Math.abs(vy);
        const az: number = Math.abs(vz);
        const anchor: number =
          ay > ax && ay >= az ? vy : az > ax && az > ay ? vz : vx;
        assert.ok(anchor >= 0);
        const rx: number = m00 * vx + m01 * vy + m02 * vz - values[k]! * vx;
        const ry: number = m01 * vx + m11 * vy + m12 * vz - values[k]! * vy;
        const rz: number = m02 * vx + m12 * vy + m22 * vz - values[k]! * vz;
        assert.ok(Math.hypot(rx, ry, rz) <= 1e-13 * scale);
        for (let j: number = k + 1; j < 3; ++j) {
          const dot: number =
            vx * vectors[3 * j]! +
            vy * vectors[3 * j + 1]! +
            vz * vectors[3 * j + 2]!;
          assert.ok(Math.abs(dot) <= 1e-14);
        }
      }
    }
  });

  test("agrees with decomposeSingularMatrix within 1e-12 on PSD covariance matrices", (): void => {
    const values: Float64Array = new Float64Array(3);
    const vectors: Float64Array = new Float64Array(9);
    const budget = {
      maxEntries: 9,
      maxSweeps: 32,
      orthogonalityTolerance: 64 * Number.EPSILON,
    };
    let state: number = 0x12345678;
    function next(): number {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000 - 0.5;
    }
    for (let trial: number = 0; trial < 24; ++trial) {
      let c00: number = 0;
      let c01: number = 0;
      let c02: number = 0;
      let c11: number = 0;
      let c12: number = 0;
      let c22: number = 0;
      for (let s: number = 0; s < 32; ++s) {
        const w: number = 0.05 + Math.abs(next());
        const dx: number = next() * 0.01;
        const dy: number = next() * 0.008;
        const dz: number = next() * 0.002;
        c00 += w * dx * dx;
        c01 += w * dx * dy;
        c02 += w * dx * dz;
        c11 += w * dy * dy;
        c12 += w * dy * dz;
        c22 += w * dz * dz;
      }
      eigenSymmetric3x3(c00, c01, c02, c11, c12, c22, values, vectors, true);
      const svd: IAutoMovieSingularDecomposition =
        AutoMovieGeometryMath.decomposeSingularMatrix(
          [
            [c00, c01, c02],
            [c01, c11, c12],
            [c02, c12, c22],
          ],
          budget,
        );
      const scale: number = Math.max(1e-18, svd.singularValues[0]!);
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(
          Math.abs(values[k]! - svd.singularValues[k]!) <= 1e-12 * scale,
          `trial ${trial} eigenvalue ${k}`,
        );
      }
      // Compare top two principal directions where eigenvalues are well separated.
      for (let k: number = 0; k < 2; ++k) {
        const gap: number =
          k === 0
            ? values[0]! - values[1]!
            : Math.min(values[0]! - values[1]!, values[1]! - values[2]!);
        if (gap <= 1e-6 * scale) continue;
        const sv: readonly number[] = svd.rightColumns[k]!;
        const alignment: number = Math.abs(
          vectors[3 * k]! * sv[0]! +
            vectors[3 * k + 1]! * sv[1]! +
            vectors[3 * k + 2]! * sv[2]!,
        );
        assert.ok(1 - alignment <= 1e-12, `trial ${trial} axis ${k}`);
      }
    }
  });
});
