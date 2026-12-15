import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanHarmonicField } from "./IHumanHarmonicField";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import { prepareHumanHarmonicField } from "./prepareHumanHarmonicField";

describe("prepareHumanHarmonicField", (): void => {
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
});
