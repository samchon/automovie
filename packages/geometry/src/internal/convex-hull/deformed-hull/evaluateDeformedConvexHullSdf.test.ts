import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { evaluateDeformedConvexHullSdf } from "./evaluateDeformedConvexHullSdf";
import { furthestPointSample } from "./furthestPointSample";

// Unit cube [-s, s]^3 with 12 triangles (8 unique vertices).
function cubeVertices(scale: number): Float64Array {
  return new Float64Array([
    -scale, -scale, -scale,
     scale, -scale, -scale,
     scale,  scale, -scale,
    -scale,  scale, -scale,
    -scale, -scale,  scale,
     scale, -scale,  scale,
     scale,  scale,  scale,
    -scale,  scale,  scale,
  ]);
}

const CUBE_TRIANGLES = new Int32Array([
  0, 2, 1, 0, 3, 2, // -Z
  4, 5, 6, 4, 6, 7, // +Z
  0, 1, 5, 0, 5, 4, // -Y
  2, 3, 7, 2, 7, 6, // +Y
  0, 4, 7, 0, 7, 3, // -X
  1, 2, 6, 1, 6, 5, // +X
]);
const CUBE_INDICES = new Int32Array([0, 1, 2, 3, 4, 5, 6, 7]);

describe("evaluateDeformedConvexHullSdf", () => {
  test("preserves unit normals and exact signed distances on sub-millimetre triangles", () => {
    const s: number = 1e-4; // 0.2 mm cube edges (teeth scale)
    const vertices = cubeVertices(s);
    const queryPoints = new Float64Array([
      0, 0, 0,           // centre: -s
      s, 0, 0,           // face boundary: 0
      2 * s, 0, 0,       // outside +X face: +s
      0.5 * s, 0, 0,     // inside: -0.5 * s
    ]);
    const res = evaluateDeformedConvexHullSdf({
      hull: { hullTriangles: CUBE_TRIANGLES, hullVertexIndices: CUBE_INDICES },
      vertices,
      queryPoints,
    });
    assert.equal(res.allDegenerate, false);
    assert.equal(res.degenerateFaceCount, 0);
    assert.ok(Math.abs(res.distances[0]! + s) <= 1e-15);
    assert.ok(Math.abs(res.distances[1]!) <= 1e-15);
    assert.ok(Math.abs(res.distances[2]! - s) <= 1e-15);
    assert.ok(Math.abs(res.distances[3]! + 0.5 * s) <= 1e-15);
  });

  test("re-orients inverted faces outward and updates support offsets on bulged hulls", () => {
    // Flip winding of every triangle to verify dynamic centroid re-orientation.
    const flipped = new Int32Array(CUBE_TRIANGLES.length);
    for (let i: number = 0; i < CUBE_TRIANGLES.length; i += 3) {
      flipped[i] = CUBE_TRIANGLES[i]!;
      flipped[i + 1] = CUBE_TRIANGLES[i + 2]!;
      flipped[i + 2] = CUBE_TRIANGLES[i + 1]!;
    }
    // Bulge vertex 6 (+s, +s, +s) outward along +X to +1.5.
    const vertices = cubeVertices(1);
    vertices[6 * 3] = 1.5;
    const res = evaluateDeformedConvexHullSdf({
      hull: { hullTriangles: flipped, hullVertexIndices: CUBE_INDICES },
      vertices,
      queryPoints: new Float64Array([
        0, 0, 0,         // interior
        1.5, 1.0, 1.0,   // bulged vertex 6 itself: enclosed on support boundary (<= 0)
        2.0, 1.0, 1.0,   // outside shifted +X face
      ]),
    });
    assert.equal(res.allDegenerate, false);
    assert.ok(res.distances[0]! < 0);
    assert.ok(res.distances[1]! <= 1e-12, `bulged support encloses vertex 6: ${res.distances[1]}`);
    assert.ok(res.distances[2]! > 0.4, `outside bulged vertex: ${res.distances[2]}`);
  });

  test("skips degenerate faces without sentinel pollution and flags all-degenerate hulls", () => {
    const vertices = new Float64Array([
      0, 0, 0,
      1, 0, 0,
      2, 0, 0, // collinear
    ]);
    const res = evaluateDeformedConvexHullSdf({
      hull: {
        hullTriangles: new Int32Array([0, 1, 2]),
        hullVertexIndices: new Int32Array([0, 1, 2]),
      },
      vertices,
      queryPoints: new Float64Array([5, 5, 5]),
    });
    assert.equal(res.allDegenerate, true);
    assert.equal(res.degenerateFaceCount, 1);
    assert.equal(res.distances[0], 0);
  });

  test("furthestPointSample selects deterministic farthest points with lowest-index ties", () => {
    const points = new Float64Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      -1, 0, 0,
      0, -1, 0,
    ]);
    const picked = furthestPointSample(points, 3);
    // From {0, 1}, indices 2, 3, 4 all tie at min distance 1 (to origin 0); lowest index 2 wins.
    assert.deepEqual([...picked], [0, 1, 2]);
    assert.deepEqual([...furthestPointSample(points, 3)], [...picked]);
  });

  test("packs unique hull vertices once per SDF evaluation and skips unused final FPS pass", () => {
    const rawVerts = cubeVertices(1);
    let vertexReads: number = 0;
    const trackedVerts = new Proxy(rawVerts, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++vertexReads;
        return Reflect.get(target, prop, target);
      },
    });
    const res = evaluateDeformedConvexHullSdf({
      hull: { hullTriangles: CUBE_TRIANGLES, hullVertexIndices: CUBE_INDICES },
      vertices: trackedVerts,
      queryPoints: new Float64Array([0, 0, 0, 2, 0, 0]),
    });
    assert.equal(res.allDegenerate, false);
    assert.ok(Math.abs(res.distances[0]! + 1) <= 1e-15);
    assert.ok(Math.abs(res.distances[1]! - 1) <= 1e-15);
    // Old code re-read all 8 unique vertices inside all 12 faces (420 reads);
    // packing unique vertices once reads <= 160 scalars (8*3 + 12*9 = 132).
    assert.ok(vertexReads <= 160, `expected <= 160 vertex reads, got ${vertexReads}`);

    const rawPts = new Float64Array(48);
    for (let i: number = 0; i < 16; ++i) rawPts[3 * i] = i;
    let pointReads: number = 0;
    const trackedPts = new Proxy(rawPts, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++pointReads;
        return Reflect.get(target, prop, target);
      },
    });
    const one = furthestPointSample(trackedPts, 1);
    assert.deepEqual([...one], [0]);
    // Old furthestPointSample ran a wasted O(N) distance scan after picking the last point (51 reads);
    // skipping the final scan when step === target - 1 reads 0 scalars for target = 1.
    assert.equal(pointReads, 0, `expected 0 point reads for target=1, got ${pointReads}`);
  });
});
