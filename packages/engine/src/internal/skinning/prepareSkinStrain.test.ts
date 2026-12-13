import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSkinStrain } from "./prepareSkinStrain";
import { prepareStretchLimit } from "./prepareStretchLimit";

/**
 * @evidence contracts/development/common.md#meaningful-documentation An in-plane turn and a reflection have identical principal stretches. Only one reverses the face in a fixed tangent frame.
 * @evidence contracts/development/testing.md#behavioral-verification Feed a single workspace rotated and reflected copies of an equilateral face with identity and rank-deficient transport, then repeat the first pose.
 * @evidence contracts/development/testing.md#independent-expectations The screen preserves the centroid. On an equilateral face of circumradius r the two zero-mean stiffness modes have eigenvalue √3/2. The lumped mass is √3 r²/4 per vertex. With screening length r/32 this weights the predicted map by 1/513 and the supplied map by 512/513. A 45° turn keeps positive winding. A reflection gives negative winding unless the orientation constraint acts. A rank-one transport determines no front.
 */
test("preserves a regular in-plane turn and repairs reversed winding only in a defined frame", (): void => {
  const r: number = 0.1;
  const height: number = r * Math.sqrt(3) / 2;
  const mesh: IAutoMovieMesh = {
    positions: [r, 0, 0, -r / 2, height, 0, -r / 2, -height, 0],
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["hips", "spine"],
      boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      weights: [0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
      // At relative residual 0.001 the absolute fit error is at most
      // 0.001 × 2√3 r / 512 < 1 μm, using the minimum screened eigenvalue.
      strain: { maximum: 2, radii: [r / 32, r / 32] },
    },
  };
  const reconstruct: ReturnType<ReturnType<typeof prepareSkinStrain>["instantiate"]> =
    prepareSkinStrain(mesh).instantiate();
  for (const [turn, rank] of [[true, 2], [false, 1], [false, 2], [true, 2]] as const) {
    const p: Float64Array = new Float64Array(9);
    const screened: Float64Array = new Float64Array(9);
    for (let i: number = 0; i < 9; i += 3) {
      const x: number = mesh.positions[i]!;
      const y: number = mesh.positions[i + 1]!;
      p[i] = turn ? (x - y) * Math.SQRT1_2 : -x;
      p[i + 1] = turn ? (x + y) * Math.SQRT1_2 : y;
      screened[i] = (512 * p[i]! + x) / 513;
      screened[i + 1] = (512 * p[i + 1]! + (rank === 2 ? y : 0)) / 513;
    }
    reconstruct(p, (
      vertices: Int32Array,
      out: Float64Array,
      slots: Int32Array,
    ): void => {
      out.fill(0);
      for (const vertex of vertices) {
        const start: number = slots[vertex]!;
        out[start] = 1;
        if (rank === 2) out[start + 4] = 1;
      }
    });
    if (turn || rank === 1) {
      // Compare the fit within the one-micrometre placement tolerance.
      for (let i: number = 0; i < 9; ++i)
        assert.ok(
          Math.abs(p[i]! - screened[i]!) < 1e-6,
          `turn ${turn}, rank ${rank}, coordinate ${i}, error ${p[i]! - screened[i]!} m`,
        );
    } else {
      const area: number =
        (p[3]! - p[0]!) * (p[7]! - p[1]!) -
        (p[4]! - p[1]!) * (p[6]! - p[0]!);
      assert.ok(area > 0, `oriented double area ${area} m²`);
    }
  }
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation Clipping extension alone can undo an inclination bound on the same face, so both are projected together. A fixed corner still leaves both columns free.
 * @evidence contracts/development/testing.md#behavioral-verification Reconstruct the unit right triangle with the origin fixed. Require the symmetric minimum and the largest singular value of the final map to satisfy their respective bounds.
 * @evidence contracts/development/testing.md#independent-expectations Each free row has cotangent stiffness 1/2 and screening mass (1/6)/(1/3) = 1/2. The screened mean of identity and a quarter turn scaled by four has diagonal 1/2, off-diagonals ±2 and norm √17/2. Spectral clipping alone lowers the diagonal to 2/√17. Identity is feasible. Allow 1e−10 for the scalar projections and the two by two eigenvalues.
 */
test("keeps the inclination bound under the extension limit", (): void => {
  const radius: number = 1 / Math.sqrt(3);
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["hips", "spine"],
      boneIndices: [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      weights: [1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
      strain: { maximum: 2, radii: [radius, radius] },
    },
  };
  const p: Float64Array = new Float64Array([0, 0, 0, 0, 4, 0, -4, 0, 0]);
  prepareSkinStrain(mesh).instantiate()(p, (
    vertices: Int32Array,
    out: Float64Array,
    slots: Int32Array,
  ): void => {
    for (const v of vertices) {
      const i: number = slots[v]!;
      out[i] = out[i + 4] = out[i + 8] = 1;
    }
  });
  assert.deepEqual(Array.from(p.subarray(0, 3)), [0, 0, 0]);
  assert.equal(p[5], 0);
  assert.equal(p[8], 0);
  const a: number = p[3]!;
  const b: number = p[6]!;
  const c: number = p[4]!;
  const d: number = p[7]!;
  const gap: number = Math.hypot(a - d, b + c);
  const low: number = (a + d - gap) / 2;
  const norm: number = (Math.hypot(a + d, b - c) + gap) / 2;
  assert.ok(low >= 0.5 - 1e-10, `symmetric minimum ${low}`);
  assert.ok(norm <= 2 + 1e-10, `maximum stretch ${norm}`);
});

test("idles the extension-only phase on the feasible 2/sqrt(17) fixture", (): void => {
  // Unit right triangle (0,0,0), (1,0,0), (0,1,0): area 1/2, inverse [1, 0, 1].
  // Vertex 0 is fixed; vertices 1 and 2 are free with block-Jacobi step 1
  // (diagonal of K + A/r^2 is 1/2 + 1/2 = 1 for radius 1/sqrt(3)).
  const faces: Int32Array = new Int32Array([0, 1, 2]);
  const inverse: Float64Array = new Float64Array([1, 0, 1]);
  const area: Float64Array = new Float64Array([0.5]);
  const active: Int32Array = new Int32Array([1, 2]);
  const step: Float64Array = new Float64Array([0, 1, 1]);
  const mate: Int32Array = new Int32Array([0, 1, 2]);
  const coupling: Float64Array = new Float64Array([0, 0, 0]);
  const frames: Float64Array = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  // Screened state of the 2/sqrt(17) counterexample: columns (1/2, 2, 0) and (-2, 1/2, 0).
  const positions: Float64Array = new Float64Array([0, 0, 0, 0.5, 2, 0, -2, 0.5, 0]);

  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(faces, inverse, area, active, step, mate, coupling, 2)();
  const combined: Float64Array = new Float64Array(9);
  const rhs: Float64Array = new Float64Array(9);
  limit(positions, combined, rhs, frames);

  // Applying the extension-only phase afterward leaves every bit unchanged
  // because the combined solve exited feasible for both constraints.
  const afterExtension: Float64Array = Float64Array.from(combined);
  rhs.fill(0);
  limit(positions, afterExtension, rhs);
  for (let i: number = 0; i < combined.length; ++i)
    assert.ok(
      Object.is(combined[i], afterExtension[i]),
      `coordinate ${i} changed after extension-only pass: ${combined[i]} vs ${afterExtension[i]}`,
    );

  // Confirm both inclination (>= 1/2) and extension (<= 2) hold on the combined result.
  const a: number = positions[3]! + combined[3]!;
  const c: number = positions[4]! + combined[4]!;
  const b: number = positions[6]! + combined[6]!;
  const d: number = positions[7]! + combined[7]!;
  const gap: number = Math.hypot(a - d, b + c);
  const low: number = (a + d - gap) / 2;
  const norm: number = (Math.hypot(a + d, b - c) + gap) / 2;
  assert.ok(low >= 0.5 - 1e-10, `symmetric minimum ${low}`);
  assert.ok(norm <= 2 + 1e-10, `maximum stretch ${norm}`);
});
