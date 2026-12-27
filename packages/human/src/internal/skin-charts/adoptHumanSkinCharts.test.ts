import assert from "node:assert/strict";
import { test } from "vitest";

import { adoptHumanSkinCharts } from "./adoptHumanSkinCharts";

test("a reversed chain takes only the chart on its side of a material seam", () => {
  for (const n of [32, 64]) {
    const corners = [0, 1, 2, 0, 3, 4];
    for (let i = n; i > 0; --i) corners.push(i + 4, i + 3, i + 3);
    const chart = new Int32Array(n + 2).fill(-1);
    chart.set([0, 1]);
    const groups = new Uint8Array(chart.length).fill(1);
    groups[0] = 0;
    let reads = 0;
    const physical = Array.from({ length: n + 5 }, (_, i) => i);
    for (let i = 0; i < physical.length; ++i)
      Object.defineProperty(physical, i, { get() { ++reads; return i; } });
    adoptHumanSkinCharts(chart, corners, physical, groups);
    assert.deepEqual([...chart], [0, ...Array<number>(n + 1).fill(1)]);
    assert.ok(reads <= 9 * n + 6);
    const seam = Int32Array.of(0, 1, -1);
    adoptHumanSkinCharts(seam, [0, 1, 2, 0, 3, 4, 0, 0, 0], physical, groups);
    assert.equal(seam[2], 1);
    assert.throws(() => adoptHumanSkinCharts(Int32Array.of(0, -1), [0, 1, 2, 0, 0, 0], physical, groups), /without area/u);
  }
});
