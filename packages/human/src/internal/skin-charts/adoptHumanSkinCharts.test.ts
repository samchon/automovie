import assert from "node:assert/strict";
import { test } from "vitest";

import { adoptHumanSkinCharts } from "./adoptHumanSkinCharts";
import { packHumanSkinBoxes } from "./packHumanSkinBoxes";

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

for (const count of [16, 32])
  test(`Skip unusable skin chart slivers without changing placement order for ${count} strips`, (): void => {
    // Each row is one unit wider than a strip. There are no width ties
    // with a free space here. Count numeric uses of each width and check
    // the layout against plain numbers as well as the known rows.
    const widths = Array<number>(count).fill(count);
    const heights = Array<number>(count).fill(1);
    const uses = new Uint32Array(count);
    const measured = new Proxy(widths, {
      get(rows, key): unknown {
        if (typeof key !== "string" || !/^\d+$/u.test(key)) return Reflect.get(rows, key);
        const i = Number(key);
        return { valueOf(): number {
          uses[i] = uses[i]! + 1;
          return rows[i]!;
        } };
      },
    });
    const places = new Float64Array(count * 2);
    const plain = new Float64Array(count * 2);
    assert.deepEqual(packHumanSkinBoxes(measured, heights, places), [count, count]);
    assert.deepEqual(packHumanSkinBoxes(widths, heights, plain), [count, count]);
    assert.deepEqual(places, plain);
    for (let i: number = 0; i < count; ++i) assert.deepEqual([...places.subarray(2 * i, 2 * i + 2)], [0, i]);

    // Three narrower charts still fit the top three spaces in reverse order.
    const edited = new Float64Array(places.length + 6);
    assert.deepEqual(packHumanSkinBoxes([...widths, 1, 1, 1], [...heights, 1, 1, 1], edited), [count + 1, count]);
    assert.deepEqual(edited.subarray(0, places.length), plain);
    assert.deepEqual([...edited.subarray(places.length)], [count, count - 1, count, count - 2, count, count - 3]);
    assert.deepEqual(packHumanSkinBoxes(widths, heights, places), [count, count]);
    assert.deepEqual(places, plain);
    // Area and maximum cost two reads, a suffix minimum at most one,
    // fitting one, and the right edge and split another three.
    assert.ok(uses.every((n) => n <= 7), JSON.stringify([...uses]));
  });

test("Skip unusable skin chart slivers without changing placement order on a swapped space", (): void => {
  const places = new Float64Array(10);
  assert.deepEqual(packHumanSkinBoxes([8, 9, 10, 2, 1], [3, 3, 3, 3, 3], places), [10, 9]);
  assert.deepEqual([...places], [0, 0, 0, 3, 0, 6, 8, 0, 9, 3]);
  // Removing a discarded slot early would move the second input chart to [21, 13].
  const mixed = new Float64Array(26);
  assert.deepEqual(packHumanSkinBoxes(
    [12, 7, 7, 6, 11, 3, 11, 13, 3, 4, 10, 10, 13],
    [2, 1, 12, 12, 11, 8, 1, 13, 10, 12, 2, 3, 6],
    mixed,
  ), [28, 31]);
  assert.deepEqual([...mixed], [
    13, 28, 13, 30, 13, 0, 20, 0, 4, 13, 18, 13, 15, 23,
    0, 0, 15, 13, 0, 13, 18, 21, 13, 25, 0, 25,
  ]);
  assert.deepEqual(packHumanSkinBoxes([], [], new Float64Array()), [0, 0]);
});
