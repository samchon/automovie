import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanHarmonicField } from "./IHumanHarmonicField";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import { createHumanHarmonicProfile } from "./createHumanHarmonicProfile";
import { prepareHumanHarmonicField } from "./prepareHumanHarmonicField";

describe("prepareHumanHarmonicField", (): void => {
  test("bounds corner telemetry without losing tracked repeats or changing the field", (): void => {
    const seen: Map<string, symbol> = new Map<string, symbol>();
    const points: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const indices: number[] = [0, 1, 2, 0, 1, 2];
    const weld: Int32Array = Int32Array.of(0, 1, 2);
    const free: Uint8Array = Uint8Array.of(1, 0, 0);
    const reference: IHumanHarmonicField = prepareHumanHarmonicField(points, indices, weld, free)!;
    for (let pass: number = 0; pass < 2; ++pass) {
      const profile: IHumanHarmonicProfile = createHumanHarmonicProfile(seen, 1);
      const field: IHumanHarmonicField = prepareHumanHarmonicField(points, indices, weld, free, undefined, profile)!;
      assert.equal(seen.size, 1);
      assert.equal(profile.counts!.harmonicCorners, 4);
      assert.equal(profile.counts!.harmonicUntrackedCorners, 2);
      assert.equal(profile.counts!.harmonicCornersTruncated, 1);
      assert.equal(profile.counts!.harmonicDuplicateCorners, 1);
      assert.equal(profile.counts!.harmonicSharedCorners, pass);
      const rhs: Float64Array = Float64Array.of(2);
      const observed: Float64Array = field.solve(rhs);
      const unobserved: Float64Array = reference.solve(rhs);
      // Each copy contributes two half-cotangents of 45 degrees. The
      // diagonal is two and a load of two gives one in a single division.
      assert.equal(observed.length, 1);
      assert.equal(unobserved.length, observed.length);
      assert.ok(Math.abs(observed[0]! - 1) <= Number.EPSILON);
      // Recording counters must preserve the result bit for bit.
      assert.ok(Object.is(observed[0], unobserved[0]));
    }
  });

  test("rebuilds the same triangle fan for changed rest shape and weld groups", (): void => {
    const indices: number[] = [5, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
    const free: Uint8Array = Uint8Array.of(0, 0, 0, 0, 1, 0);
    for (const x of [0.5, 0.25]) {
      const points: number[] = [
        0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, x, 0.5, 0, 0, 0, 0,
      ];
      for (const last of [0, 5]) {
        const weld: Int32Array = Int32Array.of(0, 1, 2, 3, 4, last);
        const field: IHumanHarmonicField | null = prepareHumanHarmonicField(points, indices, weld, free);
        assert.ok(field);
        assert.deepEqual(field.nodes, [4]);
        let sum: number = 0;
        let load: number = 0;
        field.boundary((_i: number, vertex: number, weight: number): void => {
          sum += weight;
          load += weight * (vertex === 5 ? 1 : points[vertex * 3]!);
        });
        // Linear precision gives x on the welded fan. Separating vertex 5
        // adds the bottom triangle's left basis share, 1/8 or 9/56.
        const expected: number = x + (last === 0 ? 0 : x === 0.5 ? 1 / 8 : 9 / 56);
        const value: number = field.solve(Float64Array.of(load))[0]!;
        // The dyadic fan has exact planar dot and cross products. Its
        // nonnegative sums have at most eight terms. Allow ten eps per
        // unit for division, summation and the scalar solve. Both the
        // solution and the applied load are below four in chart units.
        const error: number = 40 * Number.EPSILON;
        assert.ok(Math.abs(value - expected) < error);
        assert.ok(Math.abs(sum * value - load) < error);
      }
    }
  });

  test("distinguishes an isolated point from an unanchored free triangle", (): void => {
    const points: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 2, 2];
    const weld: Int32Array = Int32Array.of(0, 1, 2, 3);
    const indices: number[] = [0, 1, 2];
    assert.equal(
      prepareHumanHarmonicField(points, indices, weld, Uint8Array.of(0, 0, 0, 1)),
      null,
    );
    const field: IHumanHarmonicField | null = prepareHumanHarmonicField(points, indices, weld, Uint8Array.of(1, 1, 1, 1));
    assert.ok(field);
    assert.equal(field.unknown[3], -1);
    field.boundary((): never => assert.fail("No boundary vertex is fixed."));
    const zero: Float64Array = field.solve(new Float64Array(3));
    assert.equal(zero.length, 3);
    // Without anchors or forcing, the nullspace convention returns +0.
    for (const value of zero) assert.ok(Object.is(value, 0));
  });

  test("counts repeated corners separately within and across welded patches", (): void => {
    const points: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0];
    const weld: Int32Array = Int32Array.of(0, 1, 2, 0);
    const seen: Map<string, symbol> = new Map();
    const first: IHumanHarmonicProfile = createHumanHarmonicProfile(seen);
    // The repeated face contributes twice. The final face collapses on weld.
    const field: IHumanHarmonicField | null = prepareHumanHarmonicField(
      points,
      [0, 1, 2, 0, 1, 2, 0, 3, 1],
      weld,
      Uint8Array.of(1, 0, 0, 0),
      undefined,
      first,
    );
    assert.ok(field !== null);
    assert.equal(first.counts!.harmonicTriangles, 3);
    assert.equal(first.counts!.harmonicCorners, 4);
    assert.equal(first.counts!.harmonicDuplicateCorners, 2);
    assert.equal(first.counts!.harmonicSharedCorners, 0);
    const second: IHumanHarmonicProfile = createHumanHarmonicProfile(seen);
    // Only edge 0–1 of the original triangle is incident to both free sets.
    // Its seam copy has different source indices despite the common weld.
    prepareHumanHarmonicField(
      points,
      [0, 1, 2, 3, 1, 2],
      weld,
      Uint8Array.of(0, 1, 0, 0),
      undefined,
      second,
    );
    assert.equal(second.counts!.harmonicCorners, 4);
    assert.equal(second.counts!.harmonicSharedCorners, 1);
    assert.equal(second.counts!.harmonicDuplicateCorners, 0);
    // A constant boundary remains constant after repeated solves without
    // revisiting the triangles.
    for (const value of [2, -3]) {
      const rhs: Float64Array = new Float64Array(1);
      field.boundary((i: number, _vertex: number, w: number): void => {
        rhs[i]! += w * value;
      });
      assert.ok(Math.abs(field.solve(rhs)[0]! - value) <= Number.EPSILON);
    }
    assert.equal(first.counts!.harmonicScans, 1);
    assert.equal(first.counts!.harmonicCorners, 4);
  });

  test("reproduces analytic linear harmonic functions on a grid with welded seam and fixed remap", (): void => {
    // 5x5 planar grid over [0, 1] x [0, 1], plus a duplicate seam vertex at (0.5, 0.5).
    const n: number = 4;
    const stride: number = n + 1;
    const baseCount: number = stride * stride;
    const positions: number[] = [];
    for (let i: number = 0; i <= n; ++i) {
      for (let j: number = 0; j <= n; ++j) {
        positions.push(i / n, j / n, 0);
      }
    }
    // Duplicate interior centre (2, 2) at index baseCount to exercise coincident welding.
    const centre: number = 2 * stride + 2;
    positions.push(
      positions[3 * centre]!,
      positions[3 * centre + 1]!,
      positions[3 * centre + 2]!,
    );
    const vertexCount: number = baseCount + 1;
    const coincident: Int32Array = new Int32Array(vertexCount);
    for (let v: number = 0; v < baseCount; ++v) coincident[v] = v;
    coincident[baseCount] = centre;

    const indices: number[] = [];
    for (let i: number = 0; i < n; ++i) {
      for (let j: number = 0; j < n; ++j) {
        const a: number = i * stride + j;
        const b: number = (i + 1) * stride + j;
        const c: number = (i + 1) * stride + j + 1;
        const d: number = i * stride + j + 1;
        // Route one quad corner through the duplicate vertex index.
        const aUse: number = a === centre ? baseCount : a;
        indices.push(aUse, b, c, aUse, c, d);
      }
    }

    // Interior vertices are free; perimeter vertices are Dirichlet boundary.
    const free: Uint8Array = new Uint8Array(vertexCount);
    for (let i: number = 1; i < n; ++i) {
      for (let j: number = 1; j < n; ++j) {
        free[i * stride + j] = 1;
      }
    }
    // Remap boundary vertex 0 onto a virtual host index 999 to verify fixed remap.
    const fixed: Map<number, number> = new Map([[0, 999]]);
    const profile: IHumanHarmonicProfile = {
      patches: 0,
      unknowns: 0,
      edges: 0,
      solves: 0,
      iterations: 0,
    };
    const field: IHumanHarmonicField | null = prepareHumanHarmonicField(
      positions,
      indices,
      coincident,
      free,
      fixed,
      profile,
    );
    assert.ok(field !== null);
    assert.equal(field.nodes.length, 9);
    assert.equal(profile.patches, 1);
    assert.equal(profile.unknowns, 9);

    // Solve two independent linear harmonic RHS vectors sequentially to verify
    // zero cross-contamination of hoisted CG scratch buffers.
    const cases: readonly { a: number; b: number; c: number }[] = [
      { a: 2.5, b: -1.75, c: 0.4 },
      { a: -0.6, b: 3.2, c: -1.1 },
    ];
    for (const linear of cases) {
      const evalAnalytic = (v: number): number => {
        const src: number = v === 999 ? 0 : v;
        return (
          linear.a * positions[3 * src]! +
          linear.b * positions[3 * src + 1]! +
          linear.c
        );
      };
      const rhs: Float64Array = new Float64Array(field.nodes.length);
      field.boundary((row: number, vertex: number, weight: number): void => {
        rhs[row] = rhs[row]! + weight * evalAnalytic(vertex);
      });
      const solution: Float64Array = field.solve(rhs);
      for (let row: number = 0; row < field.nodes.length; ++row) {
        const node: number = field.nodes[row]!;
        const expected: number = evalAnalytic(node);
        const diff: number = Math.abs(solution[row]! - expected);
        assert.ok(
          diff <= 1e-11,
          `harmonic node ${node} error ${diff} exceeds 1e-11`,
        );
      }
    }
    assert.equal(profile.solves, 2);
    assert.ok(profile.iterations > 0);
  });

  test("solve3 matches three independent solve calls bit-for-bit across asymmetric convergence and zero RHS", (): void => {
    const n: number = 6;
    const stride: number = n + 1;
    const vertexCount: number = stride * stride;
    const positions: number[] = [];
    for (let i: number = 0; i <= n; ++i)
      for (let j: number = 0; j <= n; ++j)
        positions.push(i / n, j / n, 0);
    const coincident: Int32Array = new Int32Array(vertexCount);
    for (let v: number = 0; v < vertexCount; ++v) coincident[v] = v;
    const indices: number[] = [];
    for (let i: number = 0; i < n; ++i) {
      for (let j: number = 0; j < n; ++j) {
        const a: number = i * stride + j;
        const b: number = (i + 1) * stride + j;
        const c: number = (i + 1) * stride + j + 1;
        const d: number = i * stride + j + 1;
        indices.push(a, b, c, a, c, d);
      }
    }
    const free: Uint8Array = new Uint8Array(vertexCount);
    for (let i: number = 1; i < n; ++i)
      for (let j: number = 1; j < n; ++j)
        free[i * stride + j] = 1;
    const profileSingle: IHumanHarmonicProfile = {
      patches: 0,
      unknowns: 0,
      edges: 0,
      solves: 0,
      iterations: 0,
    };
    const profileBatched: IHumanHarmonicProfile = {
      patches: 0,
      unknowns: 0,
      edges: 0,
      solves: 0,
      iterations: 0,
    };
    const singleField: IHumanHarmonicField | null = prepareHumanHarmonicField(
      positions,
      indices,
      coincident,
      free,
      undefined,
      profileSingle,
    );
    const batchedField: IHumanHarmonicField | null = prepareHumanHarmonicField(
      positions,
      indices,
      coincident,
      free,
      undefined,
      profileBatched,
    );
    assert.ok(singleField !== null && batchedField !== null);
    const m: number = singleField.nodes.length;

    // Exercise 3-way -> 2-way -> 1-way convergence and an all-zero channel.
    const rhsConst: Float64Array = new Float64Array(m);
    const rhsLinear: Float64Array = new Float64Array(m);
    const rhsOsc: Float64Array = new Float64Array(m);
    const rhsZero: Float64Array = new Float64Array(m);
    singleField.boundary((row: number, vertex: number, weight: number): void => {
      const x: number = positions[3 * vertex]!;
      const y: number = positions[3 * vertex + 1]!;
      rhsConst[row] = rhsConst[row]! + weight * 1.25;
      rhsLinear[row] = rhsLinear[row]! + weight * (2 * x - 3 * y + 0.5);
      rhsOsc[row] =
        rhsOsc[row]! + weight * (Math.sin(7 * x) + Math.cos(11 * y));
    });

    const ref0: Float64Array = singleField.solve(rhsConst);
    const ref1: Float64Array = singleField.solve(rhsLinear);
    const ref2: Float64Array = singleField.solve(rhsOsc);
    const [b0, b1, b2]: [Float64Array, Float64Array, Float64Array] =
      batchedField.solve3(rhsConst, rhsLinear, rhsOsc);
    for (let i: number = 0; i < m; ++i) {
      assert.ok(Object.is(b0[i], ref0[i]), `channel 0 row ${i} mismatch`);
      assert.ok(Object.is(b1[i], ref1[i]), `channel 1 row ${i} mismatch`);
      assert.ok(Object.is(b2[i], ref2[i]), `channel 2 row ${i} mismatch`);
    }
    assert.equal(profileBatched.solves, profileSingle.solves);
    assert.equal(profileBatched.iterations, profileSingle.iterations);

    // Zero RHS alongside two nonzero channels.
    const refZ0: Float64Array = singleField.solve(rhsZero);
    const refZ1: Float64Array = singleField.solve(rhsOsc);
    const refZ2: Float64Array = singleField.solve(rhsConst);
    const [z0, z1, z2]: [Float64Array, Float64Array, Float64Array] =
      batchedField.solve3(rhsZero, rhsOsc, rhsConst);
    for (let i: number = 0; i < m; ++i) {
      assert.ok(Object.is(z0[i], refZ0[i]), `zero-mix channel 0 row ${i}`);
      assert.ok(Object.is(z1[i], refZ1[i]), `zero-mix channel 1 row ${i}`);
      assert.ok(Object.is(z2[i], refZ2[i]), `zero-mix channel 2 row ${i}`);
    }
    assert.equal(profileBatched.solves, profileSingle.solves);
    assert.equal(profileBatched.iterations, profileSingle.iterations);
    assert.equal(profileBatched.patches, 1);

    // Pure zero-RHS solve must exit immediately in 1 iteration instead of running `m` CG steps.
    const itersBeforeZero: number = profileBatched.iterations;
    const zeroOut: Float64Array = batchedField.solve(rhsZero);
    assert.equal(profileBatched.iterations - itersBeforeZero, 1);
    for (let i: number = 0; i < m; ++i) assert.equal(zeroOut[i], 0);
  });
});
