import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSkinStrain } from "./prepareSkinStrain";
import { prepareStretchLimit } from "./prepareStretchLimit";

test("reads the base triangle once per pose across stretch iterations", (): void => {
  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(
      new Int32Array([0, 1, 2]),
      new Float64Array([1, 0, 1]),
      new Float64Array([0.5]),
      new Int32Array([1, 2]),
      new Float64Array([0, 1, 1]),
      new Int32Array([0, 1, 2]),
      new Float64Array(3),
      2,
    )();
  const base: Float64Array = new Float64Array([0, 0, 0, 3, 0, 0, 0, 1, 0]);
  let reads: number = 0;
  const positions: Float64Array = new Proxy(base, {
    get(target: Float64Array, key: string | symbol): unknown {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  for (const width of [3, 1, 4]) {
    base[3] = width;
    reads = 0;
    const shift: Float64Array = new Float64Array(9);
    limit(positions, shift, new Float64Array(9));
    assert.ok(Math.abs(width + shift[3]! - Math.min(width, 2)) < 1e-7);
    assert.equal(reads, 9);
  }
});

test("preserves a regular in-plane turn and repairs reversed winding only in a defined frame", (): void => {
  const r: number = 0.1;
  const height: number = r * Math.sqrt(3) / 2;
  const mesh: IAutoMovieMesh = {
    positions: [r, 0, 0, -r / 2, height, 0, -r / 2, -height, 0],
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["chassis", "mast"],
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

test("keeps the inclination bound under the extension limit", (): void => {
  const radius: number = 1 / Math.sqrt(3);
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["chassis", "mast"],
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

test("keeps what the correctives add to a surface that the joints only carry", (): void => {
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["chassis", "mast"],
      boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      weights: [0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
      strain: { maximum: Infinity, radii: [1, 1] },
    },
  };
  // Binary fractions, so that every edge is the same number on both sides.
  const offsets: Float64Array = new Float64Array([0, 0, 0.25, 0.5, 0, 0, 0, -0.25, 0.5]);
  const lifted: number[] = Array.from(mesh.positions, (value: number, at: number): number => value + offsets[at]!);
  const rigid = (vertices: Int32Array, out: Float64Array, slots: Int32Array): void => {
    out.fill(0);
    for (const vertex of vertices)
      for (const k of [0, 4, 8]) out[slots[vertex]! + k] = 1;
  };
  const kept: Float64Array = Float64Array.from(lifted);
  assert.equal(prepareSkinStrain(mesh).instantiate()(kept, rigid, offsets), undefined);
  assert.deepEqual([...kept], lifted);
  const pulled: Float64Array = Float64Array.from(lifted);
  prepareSkinStrain(mesh).instantiate()(pulled, rigid);
  assert.notDeepEqual([...pulled], lifted);
});
