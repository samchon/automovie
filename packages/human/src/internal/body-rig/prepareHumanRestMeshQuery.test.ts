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

  test("work-count guard: BVH prunes distant unrelated geometry and scales sublinearly with triangle count", (): void => {
    function measureQueryPositionReads(
      subdiv: number,
      withDistantBox: boolean,
    ): {
      castReads: number;
      insideReads: number;
      distantReads: number;
      triCount: number;
    } {
      const base: { positions: number[]; indices: number[] } = subdividedBox(
        0.35,
        0.8,
        0.25,
        subdiv,
      );
      const positions: number[] = base.positions.slice();
      const indices: number[] = base.indices.slice();
      const distantStart: number = positions.length;
      if (withDistantBox) {
        const extra: { positions: number[]; indices: number[] } = subdividedBox(
          0.35,
          0.8,
          0.25,
          4,
        );
        const vertexOffset: number = positions.length / 3;
        for (let i: number = 0; i < extra.positions.length; i += 3) {
          positions.push(
            extra.positions[i]! + 10,
            extra.positions[i + 1]!,
            extra.positions[i + 2]!,
          );
        }
        for (let i: number = 0; i < extra.indices.length; ++i)
          indices.push(extra.indices[i]! + vertexOffset);
      }

      let counting: boolean = false;
      let totalReads: number = 0;
      let distantReads: number = 0;
      const trackedPositions: ArrayLike<number> = new Proxy(positions, {
        get(target: number[], prop: string | symbol): unknown {
          if (counting && typeof prop === "string") {
            const idx: number = Number(prop);
            if (Number.isInteger(idx)) {
              ++totalReads;
              if (idx >= distantStart) ++distantReads;
            }
          }
          return Reflect.get(target, prop);
        },
      });
      const query: IHumanRestMeshQuery = prepareHumanRestMeshQuery(
        trackedPositions,
        indices,
      );
      counting = true;
      const hit: number = query.cast([0, 0, 0], [1, 0, 0]);
      const castReads: number = totalReads;
      totalReads = 0;
      const inside: boolean = query.isInside([0, 0, 0]);
      const insideReads: number = totalReads;
      counting = false;
      assert.ok(Math.abs(hit - 0.35) <= 1e-12);
      assert.equal(inside, true);
      return {
        castReads,
        insideReads,
        distantReads,
        triCount: indices.length / 3,
      };
    }

    const base4: ReturnType<typeof measureQueryPositionReads> =
      measureQueryPositionReads(4, false);
    const base4WithDistant: ReturnType<typeof measureQueryPositionReads> =
      measureQueryPositionReads(4, true);
    const fine8: ReturnType<typeof measureQueryPositionReads> =
      measureQueryPositionReads(8, false);

    // Adding an unrelated distant box must incur zero query reads on its vertices.
    assert.equal(base4WithDistant.distantReads, 0);
    assert.equal(base4WithDistant.castReads, base4.castReads);
    assert.equal(base4WithDistant.insideReads, base4.insideReads);
    // Quadrupling triangle count (192 -> 768) must keep ray and parity reads strictly sublinear.
    assert.ok(
      fine8.castReads < base4.castReads * 2.5,
      `expected sublinear BVH cast reads: n4=${base4.castReads}, n8=${fine8.castReads}`,
    );
    assert.ok(
      fine8.insideReads < base4.insideReads * 2.5,
      `expected sublinear BVH inside reads: n4=${base4.insideReads}, n8=${fine8.insideReads}`,
    );
  });
});
