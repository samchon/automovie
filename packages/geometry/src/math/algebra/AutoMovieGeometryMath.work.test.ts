import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "./AutoMovieGeometryMath";

test("convex distance projects facing edges only at the exhaustive distance", () => {
  for (const n of [16, 32]) {
    const vertices = Array.from({ length: n }, (_, i) => ({
      x: Math.cos(2 * Math.PI * i / n), y: 0, z: Math.sin(2 * Math.PI * i / n),
    }));
    const read = AutoMovieGeometryMath.preparePointHullDistance(vertices);
    const point = { x: 1.4, y: 0, z: 0.1 };
    let facing = 0;
    const distances = vertices.map((a, i) => {
      const b = vertices[(i + 1) % n]!;
      const dx = b.x - a.x, dz = b.z - a.z;
      const px = point.x - a.x, pz = point.z - a.z;
      if (dx * pz < dz * px) ++facing;
      const fraction = Math.min(1, Math.max(0, (dx * px + dz * pz) / (dx * dx + dz * dz)));
      return Math.hypot(px - fraction * dx, pz - fraction * dz);
    });
    const min = Math.min;
    let clamps = 0;
    let value: number;
    try {
      Math.min = (...args) => {
        if (args.length === 2 && args[0] === 1) ++clamps;
        return min(...args);
      };
      value = read(point);
    } finally {
      Math.min = min;
    }
    assert.ok(Math.abs(value - Math.min(...distances)) < 1e-14);
    assert.equal(clamps, facing);
    assert.ok(clamps > 0 && clamps < n / 2);
  }
});

test("ordering the arrow matrix once reduces fill and survives numeric rebinding", () => {
  const api = AutoMovieGeometryMath;
  for (const n of [12, 24]) {
    const rows = Array.from({ length: n - 1 }, (_, i) => ({
      indices: [0, i + 1], weights: [1, 1], lower: null, upper: 10,
    }));
    const data = api.createQuadraticConicProgram(api.assembleQuadraticProgram({
      diagonal: Array<number>(n).fill(2), linear: Array<number>(n).fill(-1), rows,
    }));
    function fill(order: ArrayLike<number>): number {
      const graph = Array.from({ length: n + rows.length }, () => new Set<number>());
      for (const [i, row] of rows.entries())
        for (const v of row.indices) {
          graph[v]!.add(n + i);
          graph[n + i]!.add(v);
        }
      let edges = 0;
      for (const next of Array.from(order)) {
        const neighbours = graph[next]!;
        edges += neighbours.size;
        for (const a of neighbours) {
          graph[a]!.delete(next);
          for (const b of neighbours) if (a !== b) graph[a]!.add(b);
        }
      }
      return edges;
    }
    const fixed = Array.from({ length: n + rows.length }, (_, i) => i);
    const ordered = api.orderQuadraticMatrix(data);
    assert.deepEqual(Array.from(ordered).sort((a, b) => a - b), fixed);
    assert.equal(fill(ordered), 2 * rows.length);
    assert.ok(fill(fixed) > 2 * fill(ordered));
    const ints = globalThis.Int32Array;
    let caches = 0;
    try {
      // Each minimum-degree ordering allocates the same element-set cache.
      globalThis.Int32Array = new Proxy(ints, {
        construct(target, args) {
          if (args[0] === 256) ++caches;
          return Reflect.construct(target, args);
        },
      });
      api.orderQuadraticMatrix(data);
      const once = caches;
      assert.ok(once > 0);
      caches = 0;
      const bind = api.prepareQuadraticFactor(data);
      assert.equal(caches, once);
      for (const weight of [1, 2, 4])
        assert.ok(bind(data).update(new Float64Array(data.m).fill(weight)));
      assert.equal(caches, once);
      caches = 0;
      for (const weight of [1, 2, 4])
        assert.ok(api.createQuadraticFactor(data).update(new Float64Array(data.m).fill(weight)));
      assert.equal(caches, 3 * once);
    } finally {
      globalThis.Int32Array = ints;
    }
  }
});

test("reusing an interior factor preserves each numeric update and residual", () => {
  const api = AutoMovieGeometryMath;
  const data = api.equilibrateQuadraticProgram(api.createQuadraticConicProgram(
    api.assembleQuadraticProgram({
      diagonal: [2], linear: [-4], rows: [{ indices: [0], weights: [1], lower: null, upper: 1 }],
    }),
  ));
  function solve(factor: IAutoMovieCreateQuadraticFactor.IResult) {
    let updates = 0;
    const result = api.solveQuadraticInterior(data, new Float64Array(data.n + 2 * data.m), 1, {
      nonzeros: factor.nonzeros,
      update(h) {
        ++updates;
        return factor.update(h);
      },
    });
    assert.equal(result.status, 1);
    assert.ok(updates > 0);
    const x = result.primal[0]!;
    const stationarity = 2 * x - 4 + Math.abs(result.dual[0]!);
    assert.ok(Math.abs(x - 1) < 1e-7 && Math.abs(stationarity) < 1e-7);
    return { x, stationarity, updates };
  }
  const retained = api.createQuadraticFactor(data);
  for (let i = 0; i < 3; ++i)
    assert.deepEqual(solve(retained), solve(api.createQuadraticFactor(data)));
});
