import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanClosedGrid } from "../test/skin-rig/createHumanClosedGrid";
import { addressHumanSkinVertices } from "./addressHumanSkinVertices";
import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";

const SIZE: number = 24;
const { positions, indices } = createHumanClosedGrid(SIZE);
const at = (row: number, column: number): number => row * SIZE + column;
const TURN: number = 2 * Math.PI;

test.each([32, 64])("one index pass links the faces of %i closed patches in drawing order", (count) => {
  const data: number[] = [];
  const points: number[] = [];
  const chart: number[] = [];
  for (let i = 0; i < count; ++i) {
    points.push(i, 0, 0, i + 1, 0, 0, i, 1, 0, i + 0.5, 0.25, 1);
    for (const v of [0, 1, 2, 0, 3, 1, 2, 3, 0, 1, 3, 2]) data.push(4 * i + v);
    chart.push(i, 2, 0, i, 3, 0.25, i, 4, 0, i, 1, 0);
  }
  let reads = 0;
  const mesh = {
    positions: points,
    indices: new Proxy(data, {
      get(target, key, receiver) {
        if (typeof key === "string" && key !== "length") ++reads;
        return Reflect.get(target, key, receiver);
      },
    }),
    stations: "rows" as const,
  };
  const labels = new Int32Array(4 * count);
  const coordinates = Float64Array.from(chart);
  // Vertex 3 finds the unchanged face. At vertex 7 only two possible neighbours
  // belong to its patch. The first face in drawing order offers vertex 4 first.
  labels[6] = 1;
  const alone = addressHumanSkinVertices(mesh, labels, new Set([3, 7]), coordinates);
  assert.deepEqual(alone, [7]);
  assert.deepEqual([...coordinates.slice(9, 12)], [0, 3, 0.125]);
  assert.deepEqual([...coordinates.slice(21, 24)], [1, 2, 0]);
  assert.deepEqual([...coordinates.slice(24)], chart.slice(24));
  // In addition to linking the mesh, each search reads its four local faces once.
  assert.ok(reads <= data.length + 24, String(reads));
});

test("each changed vertex projects on a whole face only once, in its owner's original rows", () => {
  for (const count of [1, 2]) {
    const points: number[] = [];
    const triangles: number[] = [];
    const source: number[] = [];
    const changed = new Set<number>();
    for (let i = 0; i < count; ++i) {
      points.push(0, 0, 0, 1, 0, 0, 0, 1, 0, 0.5, 0.25, 1);
      for (const v of [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0]) triangles.push(4 * i + v);
      source.push(i, 2, 0, i, 3, 0.25, i, 4, 0, 7, 0, 0);
      changed.add(4 * i + 3);
    }
    let reads = 0;
    const mesh = {
      positions: new Proxy(points, {
        get(target, key, receiver) {
          if (typeof key === "string" && key !== "length") ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
      indices: triangles, stations: "rows" as const,
    };
    const labels = new Int32Array(4 * count);
    const coordinates = Float64Array.from(source);
    assert.deepEqual(addressHumanSkinVertices(mesh, labels, new Set(), coordinates), []);
    assert.equal(reads, 0);
    assert.deepEqual(addressHumanSkinVertices(mesh, labels, changed, coordinates), []);
    assert.equal(reads, 12 * count);
    for (let i = 0; i < count; ++i) {
      const k = 12 * i;
      assert.deepEqual([...coordinates.slice(k, k + 9)], source.slice(k, k + 9));
      assert.deepEqual([...coordinates.slice(k + 9, k + 12)], [i, 3, 0.125]);
    }
  }
});

/** Rows of a chart that runs with the height and turns with the lateral place. */
function rows(station: (row: number) => number, phase: (column: number) => number): Float64Array {
  return Float64Array.from({ length: 3 * SIZE * SIZE }, (_, i) => {
    const v: number = Math.floor(i / 3);
    return [0, station(Math.floor(v / SIZE)), phase(v % SIZE)][i % 3]!;
  });
}

/** Address the vertices anew as one surface. */
function address(coordinates: Float64Array, changed: readonly number[], labels: Int32Array = new Int32Array(SIZE * SIZE)): Float64Array {
  const next: Float64Array = coordinates.slice();
  addressHumanSkinVertices({ positions, indices }, labels, new Set(changed), next);
  return next;
}

/** Distance of two angles within half a turn. */
function apart(a: number, b: number): number {
  return Math.abs(a - b - TURN * Math.round((a - b) / TURN));
}

describe("addresses of vertices that changed their part", (): void => {
  const chart: Float64Array = rows((row) => 0.1 + 0.03 * row, (column) => 0.2 * column);
  const block: number[] = [8, 9, 10].flatMap((row) => [8, 9, 10].map((column) => at(row, column)));

  test("a linear chart runs on into a hole of any size and no two addresses are equal", (): void => {
    const next: Float64Array = address(chart, block);
    chart.forEach((value, i) => assert.ok(Math.abs(next[i]! - value) <= 1e-12, `entry ${i}`));
    const locate = prepareLocateHumanSkinPoint({ coordinates: next, owners: ["skin"], indices });
    for (const v of block) {
      const { vertices, weights } = locate({ owner: "skin", station: next[3 * v + 1]!, phase: next[3 * v + 2]! });
      assert.equal(vertices[weights.indexOf(1)], v);
    }
  });

  test("a phase runs on across the seam", (): void => {
    // The seam lies between columns 9 and 10.
    const seam: Float64Array = rows((row) => 0.03 * row, (column) => (0.2 * (column - 10) + TURN) % TURN);
    const next: Float64Array = address(seam, [at(9, 9), at(9, 10)]);
    for (const v of [at(9, 9), at(9, 10)]) {
      assert.ok(apart(next[3 * v + 2]!, seam[3 * v + 2]!) <= 1e-12);
      assert.ok(next[3 * v + 2]! >= 0 && next[3 * v + 2]! <= TURN);
    }
  });

  test("a vertex takes the part beside it and never one of another surface or across two parts", (): void => {
    // Column 9 and on is a second part and row 12 and on another surface.
    const parts: Float64Array = chart.slice();
    const labels: Int32Array = new Int32Array(SIZE * SIZE);
    for (let v = 0; v < labels.length; ++v) {
      if (v % SIZE >= 9) parts[3 * v] = 1;
      if (v >= 12 * SIZE) [parts[3 * v], labels[v]] = [2, 1];
    }
    const changed: number[] = [at(11, 4), at(11, 14)];
    for (const v of changed) parts[3 * v] = 2;
    const next: Float64Array = address(parts, changed, labels);
    assert.deepEqual(changed.map((v) => next[3 * v]), [0, 1]);
  });

  test("a vertex past an end of the chart stays inside it", (): void => {
    // The chart ends at row 10, where the surface ends too. Row 11 joins it.
    const labels: Int32Array = Int32Array.from({ length: SIZE * SIZE }, (_, v) => Number(v >= 12 * SIZE || v < SIZE));
    const ended: Float64Array = rows((row) => Math.min(1, row / 10), (column) => 0.2 * column);
    const changed: number[] = Array.from({ length: SIZE }, (_, column) => at(11, column));
    const next: Float64Array = address(ended, changed, labels);
    for (const v of changed) assert.ok(next[3 * v + 1]! > 0.9 && next[3 * v + 1]! < 1, `station ${next[3 * v + 1]}`);
    assert.equal(new Set(changed.map((v) => `${next[3 * v + 1]} ${next[3 * v + 2]}`)).size, SIZE);
  });

  test("without a whole settled triangle a vertex takes the row beside it or keeps its own", (): void => {
    const labels: Int32Array = new Int32Array(SIZE * SIZE);
    const every: number[] = Array.from(labels.keys());
    const own: Float64Array = chart.slice();
    assert.deepEqual(addressHumanSkinVertices({ positions, indices }, labels, new Set(every), own), every);
    assert.deepEqual(own, chart);
    const kept: number = at(9, 9);
    const others: number[] = every.filter((v) => v !== kept);
    const shared: Float64Array = chart.slice();
    assert.deepEqual(addressHumanSkinVertices({ positions, indices }, labels, new Set(others), shared), others);
    for (const v of every) assert.deepEqual([...shared.slice(3 * v, 3 * v + 3)], [...chart.slice(3 * kept, 3 * kept + 3)]);
  });
});
