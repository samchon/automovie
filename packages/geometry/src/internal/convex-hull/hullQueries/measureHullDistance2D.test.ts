import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureHullDistance2D } from "./measureHullDistance2D";

describe("measureHullDistance2D", () => {
  test("skips both coordinate passes for an empty partner", () => {
    for (const n of [8, 16]) {
      let reads: number = 0;
      const hull = Array.from({ length: n }, (_, i: number) => ({
        get x(): number { ++reads; return i; }, y: 0, z: 0,
      }));
      assert.equal(measureHullDistance2D(hull, []), Infinity);
      assert.equal(measureHullDistance2D([], hull), Infinity);
      assert.equal(reads, 0);
    }
  });

  const p = (x: number, z: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const box = (x: number, z: number, w: number, d: number): IAutoMovieVector3[] => [
    p(x - w / 2, z - d / 2),
    p(x + w / 2, z - d / 2),
    p(x + w / 2, z + d / 2),
    p(x - w / 2, z + d / 2),
  ];
  const both = (a: IAutoMovieVector3[], b: IAutoMovieVector3[]): number => {
    const distance: number = measureHullDistance2D(a, b);
    assert.equal(measureHullDistance2D(b, a), distance);
    return distance;
  };

  test("is the gap between the nearest sides or corners", () => {
    assert.equal(both(box(0, 0, 2, 2), box(5, 0, 2, 4)), 3);
    // Corner (1, 1) to corner (4, 5): the 3-4-5 triangle.
    assert.equal(both(box(0, 0, 2, 2), box(5, 6, 2, 2)), 5);
  });

  test("is zero where hulls meet, also when neither holds a corner of the other", () => {
    assert.equal(both(box(0, 0, 2, 2), box(0.1, 0, 0.2, 0.2)), 0);
    assert.equal(both(box(0, 0, 10, 1), box(0, 0, 1, 10)), 0);
    assert.equal(both(box(0, 0, 2, 2), box(2, 0, 2, 2)), 0);
  });

  test("takes a point and a segment as hulls and does not read heights", () => {
    assert.equal(both([p(0, 0, 9)], [p(3, 4, -2)]), 5);
    assert.equal(both([p(-1, 2), p(1, 2)], box(0, 0, 2, 2)), 1);
    assert.equal(both([p(0, 0)], box(0, 0, 2, 2)), 0);
    assert.equal(both([], box(0, 0, 2, 2)), Infinity);
  });

  test("stops immediately on zero separation between crossing convex polygons (#8178)", () => {
    // Two crossing thin strips (neither contains a vertex of the other) with 16 edges each:
    // edge 0 of stripA crosses edge 0 of stripB immediately -> returns 0 without scanning all 256 pairs.
    const stripA: IAutoMovieVector3[] = [
      p(-5, -0.1),
      p(5, -0.1),
      ...Array.from({ length: 7 }, (_, i) => p(5 - i * 0.01, -0.1 + (i + 1) * 0.025)),
      p(5, 0.1),
      p(-5, 0.1),
      ...Array.from({ length: 5 }, (_, i) => p(-5 - (i + 1) * 0.001, 0.1 - (i + 1) * 0.03)),
    ];
    const stripB: IAutoMovieVector3[] = [
      p(-0.1, -5),
      p(0.1, -5),
      p(0.1, 5),
      p(-0.1, 5),
    ];
    assert.equal(measureHullDistance2D(stripA, stripB), 0);
    assert.equal(measureHullDistance2D(stripB, stripA), 0);
  });

  test("computes O(|A| + |B|) GJK separation matching brute-force edge oracle across scales and n = 16, 32, 64", () => {
    const makeDisk = (n: number, cx: number, cz: number, r: number, phase: number = 0): IAutoMovieVector3[] =>
      Array.from({ length: n }, (_, i) => {
        const a: number = phase + (2 * Math.PI * i) / n;
        return p(cx + r * Math.cos(a), cz + r * Math.sin(a));
      });
    const bruteForceEdgeDist = (a: readonly IAutoMovieVector3[], b: readonly IAutoMovieVector3[]): number => {
      let best: number = Infinity;
      for (let i: number = 0; i < a.length; ++i) {
        const a0 = a[i]!;
        const a1 = a[(i + 1) % a.length]!;
        for (let j: number = 0; j < b.length; ++j) {
          const b0 = b[j]!;
          const b1 = b[(j + 1) % b.length]!;
          // Exact point-segment & segment-segment oracle using corner distances + projections.
          const pts: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [a0, a1, b0, b1];
          for (const [q, s0, s1] of [
            [pts[0], pts[2], pts[3]],
            [pts[1], pts[2], pts[3]],
            [pts[2], pts[0], pts[1]],
            [pts[3], pts[0], pts[1]],
          ] as const) {
            const dx: number = s1.x - s0.x;
            const dz: number = s1.z - s0.z;
            const lenSq: number = dx * dx + dz * dz;
            const t: number = lenSq > 0 ? Math.max(0, Math.min(1, ((q.x - s0.x) * dx + (q.z - s0.z) * dz) / lenSq)) : 0;
            const d: number = Math.hypot(q.x - (s0.x + t * dx), q.z - (s0.z + t * dz));
            if (d < best) best = d;
          }
        }
      }
      return best;
    };

    for (const n of [16, 32, 64]) {
      let readsA: number = 0;
      let readsB: number = 0;
      const rawA = makeDisk(n, 0, 0, 3, 0.13);
      const rawB = makeDisk(n, 10, 4, 2, 0.41);
      const trackedA = rawA.map((pt) => ({
        get x(): number { ++readsA; return pt.x; },
        y: 0,
        z: pt.z,
      }));
      const trackedB = rawB.map((pt) => ({
        get x(): number { ++readsB; return pt.x; },
        y: 0,
        z: pt.z,
      }));
      let iterations: number = 0;
      const dist = measureHullDistance2D(trackedA, trackedB, {
        onIteration: () => { ++iterations; },
      });
      const expected = bruteForceEdgeDist(rawA, rawB);
      assert.equal(readsA, n, `must read each vertex of A once (n=${n})`);
      assert.equal(readsB, n, `must read each vertex of B once (n=${n})`);
      assert.ok(iterations <= 10, `GJK iterations must stay bounded (got ${iterations} at n=${n})`);
      assert.ok(Math.abs(dist - expected) <= 1e-12, `got ${dist}, expected ${expected}`);
      assert.equal(measureHullDistance2D(rawB, rawA), dist);
    }

    // Extreme binary64 scale (1e200 and 1e-200) without overflow or underflow.
    for (const scale of [1e200, 1e-200]) {
      const a = box(0, 0, 2 * scale, 2 * scale);
      const b = box(5 * scale, 0, 2 * scale, 2 * scale);
      const d = measureHullDistance2D(a, b);
      assert.ok(Math.abs(d - 3 * scale) <= 1e-12 * scale, `scale=${scale} got=${d}`);
    }
  });
});
