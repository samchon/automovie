import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";

/**
 * A flat square in the XZ plane facing +Y, its four corners and a fifth
 * vertex apart, two triangles over the square and one on the fifth vertex.
 */
const MESH = {
  positions: [0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 5, 0, 5, 5, 0, 6, 6, 0, 5],
  normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
  indices: [0, 1, 2, 0, 2, 3, 4, 5, 6],
};

describe("prepareHumanSkinTargetShape", (): void => {
  test("lists every corner of a moved triangle, the moved shift and the moved surface's normal delta", (): void => {
    const store = prepareHumanSkinTargetShape(MESH);
    const shift: Float64Array = new Float64Array(MESH.positions.length);
    // Raise corner 2 by 1: triangle (0, 1, 2) tilts toward -X, (0, 2, 3) toward -Z.
    shift[3 * 2 + 1] = 1;
    const target = store(shift, [2]);
    assert.deepEqual(target.indices, [0, 1, 2, 3]);
    assert.deepEqual(target.positions, [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]);
    // Corner 1 lies on (0, 1, 2) only: its normal becomes that face's.
    const r: number = Math.SQRT1_2;
    const normal = (k: number): number[] => target.normals.slice(3 * k, 3 * k + 3);
    const near = (a: readonly number[], b: readonly number[]): boolean =>
      a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) < 1e-12);
    assert.ok(near(normal(1), [-r, r - 1, 0]), `corner 1: ${normal(1)}`);
    assert.ok(near(normal(3), [0, r - 1, -r]), `corner 3: ${normal(3)}`);
    // Reused: the next target starts from the rest surface again.
    shift[3 * 2 + 1] = 0;
    shift[3 * 4 + 1] = 1;
    assert.deepEqual(store(shift, [4]).indices, [4, 5, 6]);
  });

  test("a target the skinning turns shades the posed surface, carried back by the skinning's inverse", (): void => {
    const store = prepareHumanSkinTargetShape(MESH);
    const shift: Float64Array = new Float64Array(MESH.positions.length);
    shift[3 * 2 + 1] = 1;
    // A quarter turn about +X, (x, y, z) -> (x, -z, y), on every vertex: the
    // turned-back normals are the unposed target's.
    const quarter = {
      at: (v: number, out: number[]): void => {
        const y: number = MESH.positions[3 * v + 1]! + shift[3 * v + 1]!;
        const z: number = MESH.positions[3 * v + 2]! + shift[3 * v + 2]!;
        out[0] = MESH.positions[3 * v]! + shift[3 * v]!;
        out[1] = -z;
        out[2] = y;
      },
      back: (_v: number, n: readonly number[], out: number[]): void => {
        out[0] = n[0]!;
        out[1] = n[2]!;
        out[2] = -n[1]!;
      },
    };
    const turned = store(shift, [2], quarter);
    const plain = store(shift, [2]);
    assert.deepEqual(turned.indices, plain.indices);
    assert.deepEqual(turned.positions, plain.positions);
    turned.normals.forEach((x: number, i: number): void =>
      assert.ok(Math.abs(x - plain.normals[i]!) < 1e-12, `normal ${i}`),
    );
    // A shift that undoes the skinning's bend poses a flat surface: no
    // normal delta, whatever the rest-frame shape.
    const flat = store(shift, [2], {
      at: (v: number, out: number[]): void => {
        for (let k: number = 0; k < 3; ++k) out[k] = MESH.positions[3 * v + k]!;
      },
      back: (_v: number, n: readonly number[], out: number[]): void => {
        for (let k: number = 0; k < 3; ++k) out[k] = n[k]!;
      },
    });
    assert.deepEqual(flat.positions, plain.positions);
    flat.normals.forEach((x: number, i: number): void =>
      assert.ok(Math.abs(x) < 1e-12, `normal ${i}`),
    );
  });

  test("a reach-scoped fan matches the full-mesh fan bit-for-bit and expands safely on unreached moves", (): void => {
    const full = prepareHumanSkinTargetShape(MESH);
    const scoped = prepareHumanSkinTargetShape(MESH, [2]);
    const shift: Float64Array = new Float64Array(MESH.positions.length);
    shift[3 * 2 + 1] = 0.5;
    const expected = full(shift, [2]);
    const actual = scoped(shift, [2]);
    assert.deepEqual(actual.indices, expected.indices);
    assert.deepEqual(actual.positions, expected.positions);
    assert.deepEqual(actual.normals, expected.normals);

    const quarter = {
      at: (v: number, out: number[]): void => {
        const y: number = MESH.positions[3 * v + 1]! + shift[3 * v + 1]!;
        const z: number = MESH.positions[3 * v + 2]! + shift[3 * v + 2]!;
        out[0] = MESH.positions[3 * v]! + shift[3 * v]!;
        out[1] = -z;
        out[2] = y;
      },
      back: (_v: number, n: readonly number[], out: number[]): void => {
        out[0] = n[0]!;
        out[1] = n[2]!;
        out[2] = -n[1]!;
      },
    };
    const expectedPosed = full(shift, [2], quarter);
    const actualPosed = scoped(shift, [2], quarter);
    assert.deepEqual(actualPosed.indices, expectedPosed.indices);
    assert.deepEqual(actualPosed.positions, expectedPosed.positions);
    assert.deepEqual(actualPosed.normals, expectedPosed.normals);

    // Moving vertex 4 outside the declared `[2]` reach falls back to the full fan transparently.
    shift[3 * 2 + 1] = 0;
    shift[3 * 4 + 1] = 0.75;
    const expectedUnreached = full(shift, [4]);
    const actualUnreached = scoped(shift, [4]);
    assert.deepEqual(actualUnreached.indices, expectedUnreached.indices);
    assert.deepEqual(actualUnreached.positions, expectedUnreached.positions);
    assert.deepEqual(actualUnreached.normals, expectedUnreached.normals);
  });

  test("expands safely when a move hits a 1-ring boundary vertex outside a compact reach", (): void => {
    // A 4x4 planar grid (16 vertices, 18 triangles) where `reach = [0]` keeps
    // `ring1Count = 4` (`4 * 2 < 16`), so `buildScoped` stays compact (`full: false`).
    // Vertex 1 lies in `inRing1 \ inReach` and shares triangles with 2-ring vertices (2, 6).
    const gridN: number = 4;
    const positions: number[] = [];
    const normals: number[] = [];
    for (let r: number = 0; r < gridN; ++r) {
      for (let c: number = 0; c < gridN; ++c) {
        positions.push(c, 0, r);
        normals.push(0, 1, 0);
      }
    }
    const indices: number[] = [];
    for (let r: number = 0; r < gridN - 1; ++r) {
      for (let c: number = 0; c < gridN - 1; ++c) {
        const a: number = r * gridN + c;
        const b: number = a + 1;
        const d: number = a + gridN;
        const e: number = d + 1;
        indices.push(a, d, e, a, e, b);
      }
    }
    const gridMesh = { positions, normals, indices };
    const full = prepareHumanSkinTargetShape(gridMesh);
    const scoped = prepareHumanSkinTargetShape(gridMesh, [0]);
    const shift: Float64Array = new Float64Array(positions.length);

    // First verify an in-reach move on the compact scoped fan.
    shift[3 * 0 + 1] = 0.4;
    const inReachExpected = full(shift, [0]);
    const inReachActual = scoped(shift, [0]);
    assert.deepEqual(inReachActual.indices, inReachExpected.indices);
    assert.deepEqual(inReachActual.positions, inReachExpected.positions);
    assert.deepEqual(inReachActual.normals, inReachExpected.normals);

    // Moving 1-ring boundary vertex 1 (outside `reach = [0]`) touches 2-ring
    // vertices 2 and 6 and must expand to the full fan instead of corrupting indices/normals.
    shift[3 * 0 + 1] = 0;
    shift[3 * 1 + 1] = 0.6;
    const boundaryExpected = full(shift, [1]);
    const boundaryActual = scoped(shift, [1]);
    assert.deepEqual(boundaryActual.indices, boundaryExpected.indices);
    assert.deepEqual(boundaryActual.positions, boundaryExpected.positions);
    assert.deepEqual(boundaryActual.normals, boundaryExpected.normals);

    // Also verify the posed path after 1-ring boundary expansion.
    const scopedPosed = prepareHumanSkinTargetShape(gridMesh, [0]);
    const pose = {
      at: (v: number, out: number[]): void => {
        out[0] = positions[3 * v]! + shift[3 * v]!;
        out[1] = -(positions[3 * v + 2]! + shift[3 * v + 2]!);
        out[2] = positions[3 * v + 1]! + shift[3 * v + 1]!;
      },
      back: (_v: number, n: readonly number[], out: number[]): void => {
        out[0] = n[0]!;
        out[1] = n[2]!;
        out[2] = -n[1]!;
      },
    };
    const posedExpected = full(shift, [1], pose);
    const posedActual = scopedPosed(shift, [1], pose);
    assert.deepEqual(posedActual.indices, posedExpected.indices);
    assert.deepEqual(posedActual.positions, posedExpected.positions);
    assert.deepEqual(posedActual.normals, posedExpected.normals);
  });

  test("work-count guard: evaluates posed corners at most once per unique 2-ring vertex and stays invariant to unrelated mesh growth", (): void => {
    function buildGridWithExtra(extraTriangles: number): {
      positions: number[];
      normals: number[];
      indices: number[];
    } {
      const gridN: number = 4;
      const positions: number[] = [];
      const normals: number[] = [];
      for (let r: number = 0; r < gridN; ++r) {
        for (let c: number = 0; c < gridN; ++c) {
          positions.push(c, 0, r);
          normals.push(0, 1, 0);
        }
      }
      const indices: number[] = [];
      for (let r: number = 0; r < gridN - 1; ++r) {
        for (let c: number = 0; c < gridN - 1; ++c) {
          const a: number = r * gridN + c;
          const b: number = a + 1;
          const d: number = a + gridN;
          const e: number = d + 1;
          indices.push(a, d, e, a, e, b);
        }
      }
      let baseV: number = gridN * gridN;
      for (let t: number = 0; t < extraTriangles; ++t) {
        const ox: number = 20 + t * 2;
        positions.push(ox, 0, 0, ox + 1, 0, 0, ox, 0, 1);
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        indices.push(baseV, baseV + 1, baseV + 2);
        baseV += 3;
      }
      return { positions, normals, indices };
    }

    function runCounted(extraTriangles: number): {
      atCalls: number;
      backCalls: number;
      turnedCount: number;
      uniqueAtVertices: number;
    } {
      const meshData: {
        positions: number[];
        normals: number[];
        indices: number[];
      } = buildGridWithExtra(extraTriangles);
      const store: ReturnType<typeof prepareHumanSkinTargetShape> =
        prepareHumanSkinTargetShape(meshData, [0]);
      const shift: Float64Array = new Float64Array(meshData.positions.length);
      shift[3 * 0 + 1] = 0.5;
      let atCalls: number = 0;
      let backCalls: number = 0;
      const seenAt: Set<number> = new Set();
      const target: ReturnType<typeof store> = store(shift, [0], {
        at: (v: number, out: number[]): void => {
          ++atCalls;
          seenAt.add(v);
          out[0] = meshData.positions[3 * v]! + shift[3 * v]!;
          out[1] = meshData.positions[3 * v + 1]! + shift[3 * v + 1]!;
          out[2] = meshData.positions[3 * v + 2]! + shift[3 * v + 2]!;
        },
        back: (_v: number, n: readonly number[], out: number[]): void => {
          ++backCalls;
          out[0] = n[0]!;
          out[1] = n[1]!;
          out[2] = n[2]!;
        },
      });
      return {
        atCalls,
        backCalls,
        turnedCount: target.indices.length,
        uniqueAtVertices: seenAt.size,
      };
    }

    const small: ReturnType<typeof runCounted> = runCounted(0);
    const large: ReturnType<typeof runCounted> = runCounted(100);
    // Every 2-ring corner must be posed at most once (zero duplicate triangle-corner calls).
    assert.equal(small.atCalls, small.uniqueAtVertices);
    assert.equal(small.backCalls, small.turnedCount);
    // Adding 100 unrelated distant triangles must not change per-target work counts.
    assert.equal(large.atCalls, small.atCalls);
    assert.equal(large.backCalls, small.backCalls);
    assert.equal(large.turnedCount, small.turnedCount);
  });
});
