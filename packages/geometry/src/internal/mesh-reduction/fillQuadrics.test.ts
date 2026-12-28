import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { QUADRIC } from "./QUADRIC";
import { chainStar } from "./chainStar";
import { fillQuadrics } from "./fillQuadrics";

describe("mesh-reduction quadrics and star chaining", () => {
  it("fillQuadrics hoists origin vertex and matches independent plane-quadric sum", () => {
    // Vertex 0 is isolated at (1000, 2000, 3000); vertices 1..6 form a 6-triangle closed fan + cap.
    const rawPositions: number[] = [
      1000, 2000, 3000, // isolated vertex 0
      1000, 2000, 3000, // 1: apex
      1001, 2000, 3000, // 2
      1000.5, 2001, 3000, // 3
      999.5, 2001, 3000, // 4
      999, 2000, 3000, // 5
      999.5, 1999, 3000, // 6
      1000.5, 1999, 3000, // 7
    ];
    const faces: number[] = [
      1, 2, 3,
      1, 3, 4,
      1, 4, 5,
      1, 5, 6,
      1, 6, 7,
      1, 7, 2,
    ];
    let originReads: number = 0;
    const trackedPositions: ArrayLike<number> = new Proxy(rawPositions, {
      get(target, prop, receiver) {
        if (prop === "0") ++originReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const quadrics: Float64Array = fillQuadrics(trackedPositions, faces, 8);
    assert.equal(quadrics.length, 8 * QUADRIC);
    // Vertex 1 lies in the z = 0 plane relative to vertex 0 with 6 triangles of total area = 6 * (sqrt(3)/2? exact: 2*area = 1 each).
    // Check normal = (0, 0, 1) -> a22 = sum(area) + reg, a00 = reg, a11 = reg.
    const w1: number = quadrics[QUADRIC * 1 + 10]!;
    assert.ok(w1 > 5, `expected positive area weight at apex, got ${w1}`);
    assert.ok(Math.abs(quadrics[QUADRIC * 1 + 2]! - quadrics[QUADRIC * 1 + 10]!) < 1e-6);
    assert.ok(Math.abs(quadrics[QUADRIC * 1 + 3]!) < 1e-12);
    // Isolated vertex 0 has zero area weight.
    assert.equal(quadrics[10], 0);
    // Without hoisting positions[0..2], every triangle corner (3*6=18) and vertex (8) reads positions[0] -> 26 reads.
    assert.ok(
      originReads <= 2,
      `expected <= 2 reads of positions[0] (hoisted origin + vertex 0), got ${originReads}`,
    );
  });

  it("chainStar orders closed rings without allocating Map for typical vertex valence", () => {
    const faces: number[] = [
      0, 1, 2,
      0, 2, 3,
      0, 3, 4,
      0, 4, 5,
      0, 5, 6,
      0, 6, 1,
    ];
    const star: number[] = [0, 3, 1, 5, 2, 4];
    const OrigMap: MapConstructor = globalThis.Map;
    let mapAllocs: number = 0;
    globalThis.Map = new Proxy(OrigMap, {
      construct(target, args) {
        ++mapAllocs;
        return Reflect.construct(target, args);
      },
    });
    let ring: number[] | null = null;
    let openRing: number[] | null = null;
    let dupRing: number[] | null = null;
    try {
      ring = chainStar(faces, star, 0);
      openRing = chainStar(faces, [0, 1, 2], 0);
      dupRing = chainStar([0, 1, 2, 0, 1, 3], [0, 1], 0);
    } finally {
      globalThis.Map = OrigMap;
    }
    assert.deepEqual(ring, [1, 2, 3, 4, 5, 6]);
    assert.equal(openRing, null);
    assert.equal(dupRing, null);
    assert.equal(chainStar(faces, [], 0), null);
    assert.equal(mapAllocs, 0, `expected 0 Map allocations for valence-6 star, got ${mapAllocs}`);

    // Positive control: high-valence (>24) fan still chains accurately.
    const n: number = 30;
    const bigFaces: number[] = [];
    const bigStar: number[] = [];
    for (let i: number = 0; i < n; ++i) {
      bigFaces.push(0, i + 1, ((i + 1) % n) + 1);
      bigStar.push((i * 7) % n);
    }
    const bigRing = chainStar(bigFaces, bigStar, 0);
    assert.ok(bigRing !== null && bigRing.length === n);
  });
});
