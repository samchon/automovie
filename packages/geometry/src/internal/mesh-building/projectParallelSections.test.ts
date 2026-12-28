import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMeshExtract } from "../../geometry/mesh/AutoMovieGeometryMeshExtract";
import { projectParallelSections } from "./projectParallelSections";

describe("projectParallelSections", (): void => {
  test("matches AutoMovieGeometryMeshExtract.outline spans across boxes, vertices on planes, quads and multi-component shapes", (): void => {
    // Two disjoint boxes along X: [-2, -1] x [-0.5, 0.5] x [0, 2] and [1, 3] x [-1, 2] x [0, 2]
    const boxVerts = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): number[] => [
      x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0,
      x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1,
    ];
    const boxQuads = (o: number): number[][] => [
      [o + 0, o + 3, o + 2, o + 1],
      [o + 4, o + 5, o + 6, o + 7],
      [o + 0, o + 1, o + 5, o + 4],
      [o + 1, o + 2, o + 6, o + 5],
      [o + 2, o + 3, o + 7, o + 6],
      [o + 3, o + 0, o + 4, o + 7],
    ];
    const vertices: Float64Array = Float64Array.from([
      ...boxVerts(-2, -1, -0.5, 0.5, 0, 2),
      ...boxVerts(1, 3, -1, 2, 0, 2),
    ]);
    const quads: number[][] = [...boxQuads(0), ...boxQuads(8)];
    const cuts: readonly number[] = [0.25, 1.0, 1.75];

    const res = projectParallelSections(vertices, quads, cuts);
    assert.equal(res.firstAxis.length, 3);
    assert.equal(res.secondAxis.length, 3);
    for (let i: number = 0; i < 3; ++i) {
      assert.deepEqual(res.firstAxis[i], [
        { left: -2, right: -1 },
        { left: 1, right: 3 },
      ]);
      assert.deepEqual(res.secondAxis[i], [{ left: -1, right: 2 }]);
    }

    // Compare against AutoMovieGeometryMeshExtract.outline on a tapered pyramid with a vertex lying directly on a cut plane.
    const pyrVerts: Float64Array = Float64Array.from([
      -1, -1, 0,
      1, -1, 0,
      1, 1, 0,
      -1, 1, 0,
      0, 0, 1, // mid-height vertex right on z=1 cut
      0, 0, 2,
    ]);
    const pyrTris: number[][] = [
      [0, 1, 5],
      [1, 2, 5],
      [2, 3, 5],
      [3, 0, 5],
      [0, 2, 1],
      [0, 3, 2],
    ];
    const pyrCuts: readonly number[] = [0.5, 1.0, 1.5];
    const projected = projectParallelSections(pyrVerts, pyrTris, pyrCuts, 2);
    const outlineCuts = AutoMovieGeometryMeshExtract.outline(
      { positions: pyrVerts, indices: pyrTris.flat() },
      {
        origin: [0, 0, 0],
        axes: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
      },
      pyrCuts,
      2,
    );
    for (let i: number = 0; i < pyrCuts.length; ++i) {
      const pts = outlineCuts[i]!.loops.flatMap((l) => l.points);
      const minX: number = Math.min(...pts.map(([x]) => x));
      const maxX: number = Math.max(...pts.map(([x]) => x));
      const minY: number = Math.min(...pts.map(([, y]) => y));
      const maxY: number = Math.max(...pts.map(([, y]) => y));
      assert.equal(projected.firstAxis[i]!.length, 1);
      assert.equal(projected.secondAxis[i]!.length, 1);
      assert.ok(Math.abs(projected.firstAxis[i]![0]!.left - minX) <= 1e-12);
      assert.ok(Math.abs(projected.firstAxis[i]![0]!.right - maxX) <= 1e-12);
      assert.ok(Math.abs(projected.secondAxis[i]![0]!.left - minY) <= 1e-12);
      assert.ok(Math.abs(projected.secondAxis[i]![0]!.right - maxY) <= 1e-12);
    }
  });

  test("meets bit for bit at a vertex on the cut", (): void => {
    // A closed sheared prism of height 49: 49 * (1 / 49) rounds below one.
    const prism: readonly number[] = [
      0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0,
      1, 1, 49, 2, 1, 49, 2, 2, 49, 1, 2, 49,
    ];
    const quads: number[][] = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ];
    const top = projectParallelSections(prism, quads, [49]);
    assert.deepEqual(top.firstAxis, [[{ left: 1, right: 2 }]]);
    assert.deepEqual(top.secondAxis, [[{ left: 1, right: 2 }]]);

  });

  test("meets bit for bit along a shared edge", (): void => {
    // Edge 0-1 is the long edge of the first triangle and a short edge of the second.
    const pair: readonly number[] = [
      0, 0, 0, 49, 49, 49, -10, -10, 0, 10, 10, 0,
    ];
    const cuts: readonly number[] = Array.from({ length: 48 }, (_, i): number => i + 1);
    const met = projectParallelSections(pair, [[0, 2, 1], [3, 0, 1]], cuts);
    for (const [i, cut] of cuts.entries()) {
      // The two outer edges run from -10 and 10 to 49. A run in two pieces shows the gap.
      for (const runs of [met.firstAxis[i]!, met.secondAxis[i]!]) {
        assert.equal(runs.length, 1, `cut ${cut}`);
        assert.ok(Math.abs(runs[0]!.left - (59 * cut - 490) / 49) <= 1e-13);
        assert.ok(Math.abs(runs[0]!.right - (39 * cut + 490) / 49) <= 1e-13);
      }
    }
  });

  test("work-count guard: skips triangles outside cut spans in O(V log K + crossings)", (): void => {
    // 64 thin bands stacked along Z; query only 2 cuts inside band 32.
    const bands: number = 64;
    const raw: number[] = [];
    const faces: number[][] = [];
    for (let b: number = 0; b < bands; ++b) {
      const z0: number = b;
      const z1: number = b + 0.9;
      const base: number = raw.length / 3;
      raw.push(
        0, 0, z0,
        1, 0, z0,
        0, 1, z1,
      );
      faces.push([base, base + 1, base + 2]);
    }
    let coordReads: number = 0;
    const tracked: ArrayLike<number> = new Proxy(raw, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++coordReads;
        return Reflect.get(target, prop);
      },
    });

    const cuts: readonly number[] = [32.2, 32.6];
    const res = projectParallelSections(tracked, faces, cuts, 2);
    assert.equal(res.firstAxis[0]!.length, 1);
    assert.equal(res.firstAxis[1]!.length, 1);
    // Each of the 192 vertices is binned once (192 reads), and ONLY the 1 crossing triangle is interpolated (< 40 extra reads).
    assert.ok(coordReads < 260, `expected O(V + crossings) reads, got ${coordReads}`);

    // Positive control: adding a cut in band 10 increases reads and populates that cut.
    let readsMore: number = 0;
    const trackedMore: ArrayLike<number> = new Proxy(raw, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++readsMore;
        return Reflect.get(target, prop);
      },
    });
    const resMore = projectParallelSections(trackedMore, faces, [10.4, 32.2, 32.6], 2);
    assert.equal(resMore.firstAxis[0]!.length, 1);
    assert.ok(readsMore > coordReads);
  });

  test("batch sorts and merges runs without per-crossing Array.splice shifts", (): void => {
    const n: number = 100;
    const raw: number[] = [];
    const faces: number[][] = [];
    for (let i: number = n - 1; i >= 0; --i) {
      const x0: number = i * 2;
      const base: number = raw.length / 3;
      raw.push(x0, 0, 0, x0 + 1, 0, 0, x0 + 0.5, 1, 2);
      faces.push([base, base + 1, base + 2]);
    }
    const origSplice = Array.prototype.splice;
    let spliceCalls: number = 0;
    Array.prototype.splice = function <T>(this: T[], ...args: unknown[]): T[] {
      ++spliceCalls;
      return origSplice.apply(this, args as [number, number]);
    } as typeof Array.prototype.splice;
    let res: ReturnType<typeof projectParallelSections>;
    try {
      res = projectParallelSections(raw, faces, [1], 2);
    } finally {
      Array.prototype.splice = origSplice;
    }
    assert.equal(res.firstAxis[0]!.length, n);
    assert.equal(spliceCalls, 0, `expected 0 Array.splice calls, got ${spliceCalls}`);
  });
});
