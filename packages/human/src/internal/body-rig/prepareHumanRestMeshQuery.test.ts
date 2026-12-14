import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { castHumanSkinRay } from "./castHumanSkinRay";
import type { IHumanRestMeshQuery } from "./IHumanRestMeshQuery";
import { isInsideHumanSkin } from "./isInsideHumanSkin";
import { prepareHumanRestMeshQuery } from "./prepareHumanRestMeshQuery";

/** Build a closed triangulated box subdivided `n` times per face edge. */
function subdividedBox(
  hx: number,
  hy: number,
  hz: number,
  n: number,
): { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  const faces: readonly {
    origin: readonly [number, number, number];
    u: readonly [number, number, number];
    v: readonly [number, number, number];
  }[] = [
    { origin: [-hx, -hy, hz], u: [2 * hx, 0, 0], v: [0, 2 * hy, 0] },
    { origin: [hx, -hy, -hz], u: [-2 * hx, 0, 0], v: [0, 2 * hy, 0] },
    { origin: [hx, -hy, hz], u: [0, 0, -2 * hz], v: [0, 2 * hy, 0] },
    { origin: [-hx, -hy, -hz], u: [0, 0, 2 * hz], v: [0, 2 * hy, 0] },
    { origin: [-hx, hy, hz], u: [2 * hx, 0, 0], v: [0, 0, -2 * hz] },
    { origin: [-hx, -hy, -hz], u: [2 * hx, 0, 0], v: [0, 0, 2 * hz] },
  ];
  for (const face of faces) {
    const base: number = positions.length / 3;
    for (let i: number = 0; i <= n; ++i) {
      const s: number = i / n;
      for (let j: number = 0; j <= n; ++j) {
        const t: number = j / n;
        positions.push(
          face.origin[0] + s * face.u[0] + t * face.v[0],
          face.origin[1] + s * face.u[1] + t * face.v[1],
          face.origin[2] + s * face.u[2] + t * face.v[2],
        );
      }
    }
    const stride: number = n + 1;
    for (let i: number = 0; i < n; ++i) {
      for (let j: number = 0; j < n; ++j) {
        const a: number = base + i * stride + j;
        const b: number = base + (i + 1) * stride + j;
        const c: number = base + (i + 1) * stride + j + 1;
        const d: number = base + i * stride + j + 1;
        indices.push(a, b, c, a, c, d);
      }
    }
  }
  return { positions, indices };
}

describe("prepareHumanRestMeshQuery", (): void => {
  test("matches brute-force isInsideHumanSkin and castHumanSkinRay bit-for-bit", (): void => {
    const mesh = subdividedBox(0.35, 0.8, 0.25, 4);
    const query: IHumanRestMeshQuery = prepareHumanRestMeshQuery(
      mesh.positions,
      mesh.indices,
    );

    // Interior, exterior, shared-edge grazing, and corner-grazing parity points.
    const parityPoints: readonly (readonly [number, number, number])[] = [
      [0, 0, 0],
      [0.1, -0.4, 0.05],
      [0, 0.55, 0],
      [0.1, 0.55, 0],
      [-0.349, -0.799, -0.249],
      [0.36, 0, 0],
      [-1, -1, -1],
      [0, 0.9, 0],
      [0.1, 0.1, -0.3],
    ];
    for (const p of parityPoints) {
      assert.equal(
        query.isInside(p),
        isInsideHumanSkin(mesh.positions, mesh.indices, p),
        `parity mismatch at ${JSON.stringify(p)}`,
      );
    }

    // Axis-aligned, diagonal, grazing, internal, external, and miss rays.
    const dirs: readonly (readonly [number, number, number])[] = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
      [3 / 5, 4 / 5, 0],
      [-3 / 13, 4 / 13, 12 / 13],
      [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)],
    ];
    const origins: readonly (readonly [number, number, number])[] = [
      [0, 0, 0],
      [0.12, -0.31, 0.08],
      [-0.6, 0.2, 0.0],
      [0.35, 0, 0],
      [0, 1.2, 0],
    ];
    for (const origin of origins) {
      for (const dir of dirs) {
        const expected: number = castHumanSkinRay(
          mesh.positions,
          mesh.indices,
          origin,
          dir,
        );
        const actual: number = query.cast(origin, dir);
        assert.equal(
          actual,
          expected,
          `ray mismatch from ${JSON.stringify(origin)} dir ${JSON.stringify(dir)}`,
        );
      }
    }
  });

  test("handles an empty triangle list cleanly", (): void => {
    const query: IHumanRestMeshQuery = prepareHumanRestMeshQuery([], []);
    assert.equal(query.isInside([0, 0, 0]), false);
    assert.equal(query.cast([0, 0, 0], [1, 0, 0]), Infinity);
  });
});
