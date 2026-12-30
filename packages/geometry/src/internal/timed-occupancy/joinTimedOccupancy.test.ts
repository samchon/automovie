import type { IAutoMovieLayoutCheck, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLayoutCheck } from "../../space/AutoMovieGeometryLayoutCheck";
import { AutoMovieGeometryTimedOccupancy } from "../../space/AutoMovieGeometryTimedOccupancy";

test("simultaneous strips prune spatial comparisons on each axis and keep time counts", () => {
  for (const n of [128, 256])
    for (const axis of ["x", "y", "z"] as const) {
      let reads: number = 0;
      const point = (i: number, side: number): IAutoMovieVector3 => ({
        get x() { ++reads; return axis === "x" ? 3 * i + side : side; },
        get y() { ++reads; return axis === "y" ? 3 * i + side : side; },
        get z() { ++reads; return axis === "z" ? 3 * i + side : side; },
      });
      const items: IAutoMovieLayoutCheck.IItem[] = Array.from({ length: n }, (_, i) => ({
        id: String(i).padStart(3, "0"), role: "prop", frozen: false, start: 0, end: 10,
        bounds: { min: point(i, 0), max: point(i, 1) },
      }));
      const all: number = n * (n - 1) / 2;
      const limit: number = (14 + 2 * (32 - Math.clz32(n - 1))) * n;
      const joined = AutoMovieGeometryTimedOccupancy.join(items);
      assert.ok(joined.success);
      assert.deepEqual(joined.value, { pairs: [], counts: { tested: all, skipped: 0 } });
      assert.ok(reads <= limit);
      reads = 0;
      const layout = AutoMovieGeometryLayoutCheck.check({ items, allowances: [] });
      assert.ok(layout.success);
      assert.deepEqual(layout.value, {
        pass: true, blocks: [], counts: { tested: all, skipped: 0, frozen: 0, allowed: 0 },
      });
      assert.ok(reads <= limit);
      reads = 0;
      for (let i: number = 0; i < n; ++i)
        for (let j: number = i + 1; j < n; ++j)
          assert.ok(items[i]!.bounds.max[axis] < items[j]!.bounds.min[axis]);
      assert.ok(reads > limit);
    }
});

test("dense mixed intervals count time contacts and retain only touching boxes", () => {
  const items: IAutoMovieLayoutCheck.IItem[] = [];
  const allowances: IAutoMovieLayoutCheck.IAllowance[] = [];
  for (let i: number = 0; i < 32; ++i) {
    for (const [id, start, end, offset] of [
      ["A", 0, 10, 5], ["B", 1, 1, 0], ["C", 1, 2, 1],
      ["D", 2, 2, 2], ["E", 11, 15, 5],
    ] as const) {
      const x: number = 10 * i + offset;
      items.push({
        id: id + i, role: "prop", frozen: id === "B" || id === "C", start, end,
        bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } },
      });
    }
    allowances.push({ a: "D" + i, b: "C" + i, start: 2, end: 2, reason: "touch" });
  }
  for (const order of [items, items.slice().reverse()]) {
    const result = AutoMovieGeometryLayoutCheck.check({ items: order, allowances });
    assert.ok(result.success);
    assert.deepEqual(result.value, {
      pass: true, blocks: [], counts: { tested: 7600, skipped: 5120, frozen: 32, allowed: 32 },
    });
  }
});
