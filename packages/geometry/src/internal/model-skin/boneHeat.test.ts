import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boneHeat } from "./boneHeat";

/** Simple closed tetrahedron mesh with two disjoint option. */
function tetrahedron(shiftX: number = 0): {
  vertices: IAutoMovieVector3[];
  triangles: number[];
} {
  const vertices: IAutoMovieVector3[] = [
    { x: shiftX + 0, y: 0, z: 0 },
    { x: shiftX + 1, y: 0, z: 0 },
    { x: shiftX + 0.5, y: 1, z: 0 },
    { x: shiftX + 0.5, y: 0.5, z: 1 },
  ];
  const triangles: number[] = [
    0, 2, 1,
    0, 1, 3,
    1, 2, 3,
    2, 0, 3,
  ];
  return { vertices, triangles };
}

describe("boneHeat", () => {
  test("computes partition of unity, symmetric splits, multi-bar ties, held shares, cold islands, and rejects empty bones", () => {
    const { vertices, triangles } = tetrahedron(0);
    // Reject empty bones.
    assert.throws(
      () => boneHeat({ vertices, triangles, bones: [[]], tolerance: 1e-9, sees: () => true }),
      /needs a bone/,
    );

    // Two bars on bone 0 tied equidistantly with one bar on bone 1 at the centre of the base.
    const tied = boneHeat({
      vertices,
      triangles,
      bones: [
        [
          [{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }],
          [{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }],
        ],
        [
          [{ x: 0.5, y: 0.5, z: 0.2 }, { x: 0.5, y: 0.5, z: 0.2 }],
        ],
      ],
      tolerance: 1e-9,
      sees: () => true,
    });
    assert.deepEqual(tied.blind, []);
    // Bone 0 and bone 1 are equidistant (each counts once per bone, not per bar): exact 0.5 / 0.5 split!
    for (let v: number = 0; v < vertices.length; ++v) {
      assert.ok(Math.abs(tied.weights[0]![v]! - 0.5) <= 1e-11);
      assert.ok(Math.abs(tied.weights[1]![v]! - 0.5) <= 1e-11);
    }

    // Held vertex keeps exact shares; permutation of bones permutes output weights covariantly.
    const held: Map<number, ReadonlyMap<number, number>> = new Map([
      [0, new Map([[0, 0.25], [1, 0.75]])],
    ]);
    const bonesAB: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[{ x: 0.2, y: 0.2, z: 0.2 }, { x: 0.3, y: 0.2, z: 0.2 }]],
      [[{ x: 0.7, y: 0.2, z: 0.2 }, { x: 0.8, y: 0.2, z: 0.2 }]],
    ];
    const ab = boneHeat({ vertices, triangles, bones: bonesAB, tolerance: 1e-9, sees: () => true, held });
    const heldBA: Map<number, ReadonlyMap<number, number>> = new Map([
      [0, new Map([[0, 0.75], [1, 0.25]])],
    ]);
    const ba = boneHeat({
      vertices,
      triangles,
      bones: [bonesAB[1]!, bonesAB[0]!],
      tolerance: 1e-9,
      sees: () => true,
      held: heldBA,
    });
    assert.ok(Math.abs(ab.weights[0]![0]! - 0.25) <= 1e-12);
    assert.ok(Math.abs(ab.weights[1]![0]! - 0.75) <= 1e-12);
    for (let v: number = 0; v < vertices.length; ++v) {
      assert.ok(Math.abs(ab.weights[0]![v]! - ba.weights[1]![v]!) <= 1e-12);
      assert.ok(Math.abs(ab.weights[1]![v]! - ba.weights[0]![v]!) <= 1e-12);
    }

    // Disconnected cold island (vertices 4..7 cannot see any bone) reports one blind representative.
    const second = tetrahedron(10);
    const twoVerts: IAutoMovieVector3[] = [...vertices, ...second.vertices];
    const twoTris: number[] = [...triangles, ...second.triangles.map((i) => i + 4)];
    const withCold = boneHeat({
      vertices: twoVerts,
      triangles: twoTris,
      bones: bonesAB,
      tolerance: 1e-9,
      sees: (v) => v < 4,
    });
    assert.deepEqual(withCold.blind, [4]);
  });

  test("reads triangle indices 3*T times, bar endpoints <= 9*B times independent of V, and minimizes sees calls", () => {
    // Subdivide a grid into V = 25 vertices, T = 32 triangles.
    const vertices: IAutoMovieVector3[] = [];
    for (let j: number = 0; j < 5; ++j)
      for (let i: number = 0; i < 5; ++i) vertices.push({ x: i, y: j, z: 0 });
    const rawTris: number[] = [];
    for (let j: number = 0; j < 4; ++j)
      for (let i: number = 0; i < 4; ++i) {
        const a: number = j * 5 + i;
        rawTris.push(a, a + 1, a + 6, a, a + 6, a + 5);
      }
    const T: number = rawTris.length / 3;
    let triReads: number = 0;
    const countedTris: readonly number[] = new Proxy(rawTris, {
      get(target: number[], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++triReads;
        return Reflect.get(target, prop, receiver);
      },
    });

    let barScalarReads: number = 0;
    const trackPt = (x: number, y: number, z: number): IAutoMovieVector3 => ({
      get x(): number { ++barScalarReads; return x; },
      get y(): number { ++barScalarReads; return y; },
      get z(): number { ++barScalarReads; return z; },
    });
    const rawBars: [IAutoMovieVector3, IAutoMovieVector3][][] = [
      [[trackPt(0.5, 2, 0.2), trackPt(0.5, 2, 0.8)]],
      [[trackPt(2.5, 2, 0.2), trackPt(2.5, 2, 0.8)]],
      [[trackPt(4.5, 2, 0.2), trackPt(4.5, 2, 0.8)]],
    ];
    const B: number = rawBars.length;
    const held: Map<number, ReadonlyMap<number, number>> = new Map([
      [0, new Map([[0, 1]])],
      [24, new Map([[2, 1]])],
    ]);

    // Case 1: Unique visible nearest bar -> 1 sees call per free vertex, 0 for held vertices.
    let seesCalls: number = 0;
    const capturedPoints: [number, number, number][] = [];
    const seenVerts: Set<number> = new Set();
    boneHeat({
      vertices,
      triangles: countedTris,
      bones: rawBars,
      tolerance: 1e-9,
      held,
      sees: (v, point) => {
        ++seesCalls;
        seenVerts.add(v);
        // Capture immediately because scratchPoint is reused across calls.
        capturedPoints.push([point.x, point.y, point.z]);
        return true;
      },
    });
    assert.equal(triReads, 3 * T);
    assert.ok(barScalarReads <= 9 * B, `${barScalarReads} > ${9 * B}`);
    assert.equal(seesCalls, vertices.length - held.size);
    assert.equal(seenVerts.has(0), false);
    assert.equal(seenVerts.has(24), false);
    assert.equal(capturedPoints.length, seesCalls);

    // Case 2: Nearest bar hidden (bone 0 hidden), next visible -> <= B sees calls per free vertex.
    let hiddenSees: number = 0;
    const hiddenRes = boneHeat({
      vertices,
      triangles: rawTris,
      bones: [
        [[{ x: 0.5, y: 2, z: 0.2 }, { x: 0.5, y: 2, z: 0.8 }]],
        [[{ x: 2.5, y: 2, z: 0.2 }, { x: 2.5, y: 2, z: 0.8 }]],
        [[{ x: 4.5, y: 2, z: 0.2 }, { x: 4.5, y: 2, z: 0.8 }]],
      ],
      tolerance: 1e-9,
      held,
      sees: (_, _point, bone) => {
        ++hiddenSees;
        return bone !== 0;
      },
    });
    assert.ok(hiddenSees <= (vertices.length - held.size) * B);
    // Bone 0 has weight 0 at vertex 24 (held) and decreases across free vertices since it is hidden.
    assert.equal(hiddenRes.blind.length, 0);
  });
});
