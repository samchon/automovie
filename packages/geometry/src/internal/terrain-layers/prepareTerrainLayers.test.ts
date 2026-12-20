import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITerrainLayer } from "./ITerrainLayer";
import { prepareTerrainLayers } from "./prepareTerrainLayers";

const base: ITerrainLayer = {
  id: 1,
  priority: 10,
  layer: 0,
  minX: 0,
  maxX: 10,
  minZ: 0,
  maxZ: 10,
  surface: 0,
};

test("adjacent terrain owns the seam once, excluding both maximum edges", () => {
  const select: ReturnType<typeof prepareTerrainLayers> = prepareTerrainLayers([
    base, { ...base, id: 2, minX: 10, maxX: 20, surface: 3 },
  ]);
  assert.equal(select(0, 0), 0);
  assert.equal(select(10 - 8 * Number.EPSILON, 0), 0);
  assert.equal(select(10, 0), 3);
  assert.equal(select(20, 0), null);
  assert.equal(select(10, 10), null);
  assert.equal(select(-Number.MIN_VALUE, 5), null);
});

test("layer, priority and id decide overlaps and a cut hides all lower terrain", () => {
  const layers: ITerrainLayer[] = [
    base,
    { ...base, id: 2, layer: 1, priority: -1, minZ: 2, surface: 4 },
    { ...base, id: 4, layer: 1, priority: 1, minZ: 4, surface: 7 },
    { ...base, id: 5, layer: 1, priority: 1, minZ: 6, surface: null },
  ];
  for (const input of [layers, [...layers].reverse()]) {
    const select: ReturnType<typeof prepareTerrainLayers> = prepareTerrainLayers(input);
    assert.deepEqual([7, 5, 1, 3, 5].map((z: number) => select(1, z)), [null, 7, 0, 4, 7]);
  }
});

test("snapshot reads never revisit input bounds or a rejected edit", () => {
  let reads: number = 0;
  let edge: number = 10;
  const layer: ITerrainLayer = {
    ...base,
    get maxX(): number {
      reads++;
      return edge;
    },
  };
  const original: ReturnType<typeof prepareTerrainLayers> = prepareTerrainLayers([layer]);
  edge = 0;
  assert.throws(() => prepareTerrainLayers([layer]), RangeError);
  edge = 5;
  const current: ReturnType<typeof prepareTerrainLayers> = prepareTerrainLayers([layer]);
  for (const x of [7, 0, 7, 5]) {
    assert.equal(original(x, 3), 0);
    assert.equal(current(x, 3), x < 5 ? 0 : null);
  }
  assert.equal(reads, 3);
  assert.throws(() => prepareTerrainLayers([base, base]), RangeError);
  for (const invalid of [{ minX: -Infinity }, { maxX: Infinity }, { minZ: -Infinity }, { maxZ: Infinity }])
    assert.throws(() => prepareTerrainLayers([{ ...base, ...invalid }]), RangeError);
});
