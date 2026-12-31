import assert from "node:assert/strict";

import type { IAutoMovieMesh } from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanEyeRanges } from "../eye-rig/prepareHumanEyeRanges";
import { HUMAN_LASH_LAW } from "./HUMAN_LASH_LAW";
import { prepareHumanLashAnchor } from "./prepareHumanLashAnchor";
import { prepareHumanLashRow } from "./prepareHumanLashRow";
import { readHumanLashSeat } from "./readHumanLashSeat";

test.each([8, 16])("bounds %i rim sites in a single pass before any anchor query", (count) => {
  const rim = Array.from({ length: count }, (_, i) => i);
  const points = rim.flatMap((i) => [0, 0, i / 10000]);
  points.push(0, 0, 0, 0, 0.002, 0, 0, 0, 0.002);
  let reads = 0;
  const positions = new Proxy(points, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) < 3 * count) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const indices = [count, count + 1, count + 2];
  const anchor = prepareHumanLashAnchor({ positions, indices }, rim, 0.002);
  assert.deepEqual(anchor([0, 0, 0]), { corners: indices, weights: [1, 0, 0], point: [0, 0, 0] });
  assert.equal(reads, 3 * count);
});

test.each([8, 16])("keeps the projected seat of each of %i lash roots without resampling the face", (count) => {
  const plane = [0.01, 0, 0, 0.01, 0, 0.02, 0.01, 0.02, 0.01];
  let reads = 0;
  const measured = new Proxy(plane, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const makeRow = (positions: number[], seed: number) => prepareHumanLashRow(
    { positions, indices: [0, 1, 2] }, [0, 1], [0, 0, 0], "right", "upper",
    {
      ...HUMAN_LASH_LAW, medialExclusion: 0, lateralExclusion: 0,
      upper: { ...HUMAN_LASH_LAW.upper, perMm: count / 20 },
    },
    seed,
  );
  const control = makeRow(plane, 7);
  const results: number[] = [];
  for (const seed of [7, 8, 7]) {
    reads = 0;
    const row = makeRow(measured, seed);
    assert.ok(row);
    assert.equal(row.roots.length, count);
    if (seed === 7) assert.deepEqual(row, control);
    else assert.notDeepEqual(row, control);
    for (const root of row.roots) assert.deepEqual(root.seat, readHumanLashSeat(plane, root));
    results.push(reads);
  }
  // Two rim points for bounds and front, one triangle for bounds, then
  // at most nine coordinates for projection and nine for the winning point.
  const limit = 2 * 6 + 9 + 18 * (2 + count);
  assert.ok(results.every((reads) => reads <= limit), JSON.stringify(results));
});

test("a lash can land between the corners of a tall face and keeps the first of two equal seats", (): void => {
  // Two identical faces straddle the rim at vertex zero. Neither has a
  // corner within a millimetre of it. A distant block separates the ties.
  const face: number[] = [0, -0.002, -0.002, 0, -0.002, 0.002, 0, 0.002, 0];
  const positions: number[] = [
    0, 0, 0, ...face, ...face, 0, 1, 0, 0, 1, 0.001, 0, 1.001, 0,
  ];
  const indices: number[] = [4, 5, 6];
  for (let i: number = 0; i < 63; ++i) indices.push(7, 8, 9);
  indices.push(1, 2, 3);
  const mesh: IAutoMovieMesh = { positions, indices, normals: null, uvs: null, skin: null };
  const plain = prepareHumanLashAnchor({ positions, indices }, [0], 0.001);
  const indexed = prepareHumanLashAnchor({ positions, indices, ranges: prepareHumanEyeRanges(mesh) }, [0], 0.001);
  assert.deepEqual(indexed([0, 0, 0]), plain([0, 0, 0]));
  assert.deepEqual(indexed([0, 0, 0]).corners, [4, 5, 6]);
});

test("opposite lids share the search blocks and never rescan a distant face", (): void => {
  for (const count of [32, 64]) {
    const positions = [0, 0, 0, 0, 0, 0.001, 0, 0.001, 0, 0, 1, 0, 0, 1, 0.001, 0, 1.001, 0];
    const indices: number[] = [];
    for (let i: number = 0; i < count; ++i) indices.push(3, 4, 5);
    indices.push(0, 1, 2);
    let reads: number = 0;
    for (let i: number = 0; i < 3 * count; ++i) {
      const corner: number = indices[i]!;
      Object.defineProperty(indices, i, { get: (): number => { ++reads; return corner; } });
    }
    const ranges = prepareHumanEyeRanges({ positions, indices, normals: null, uvs: null, skin: null });
    assert.equal(reads, 0);
    for (const rim of [[0], [1], [2], [0]]) {
      const seat = prepareHumanLashAnchor({ positions, indices, ranges }, rim, 0.002);
      assert.deepEqual(seat([0, 0, 0]).corners, [0, 1, 2]);
      assert.equal(reads, 3 * count);
    }
    assert.deepEqual(ranges(2, 3), []);
    assert.equal(reads, 3 * count);
  }
});

test("lash anchor queries prune distant lateral lid triangles via z-bins", (): void => {
  // 80 triangles arrayed along z from 0 to 0.032 m.
  const triCount: number = 80;
  const rawPositions: number[] = [];
  const indices: number[] = [];
  const rim: number[] = [];
  for (let t: number = 0; t < triCount; ++t) {
    const z0: number = 0.0004 * t;
    const z1: number = z0 + 0.00035;
    const v: number = 3 * t;
    rawPositions.push(0, 0, z0, 0, 0.001, z0, 0, 0, z1);
    indices.push(v, v + 1, v + 2);
    if (t === 0 || t === triCount - 1) rim.push(v);
  }
  let farReads: number = 0;
  // Triangles 40..79 sit on the far half of the lid.
  const farStart: number = 3 * 3 * 40;
  const positions: ArrayLike<number> = new Proxy(rawPositions, {
    get(target: number[], key: string | symbol): unknown {
      if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= farStart) ++farReads;
      return Reflect.get(target, key) as unknown;
    },
  });
  const anchor = prepareHumanLashAnchor({ positions, indices }, rim, 0.002);
  farReads = 0;
  for (let i: number = 0; i < 40; ++i) {
    const hit = anchor([0.0001, 0.0002, 0.0002 + 0.0001 * i]);
    assert.ok(hit.corners[0] < 3 * 20);
  }
  assert.equal(farReads, 0, `expected z-bin pruning to skip far lid half, got ${farReads} reads`);
});

test("a closer lash seat wins within the first bin and across its edge", (): void => {
  // A 16 mm interval makes millimetre bins. The first seat lies 0.8 mm
  // forward. The next is 0.4 mm forward and at most 0.3 mm to the side.
  for (const z of [0.00075, 0.00105])
    for (const count of [32, 64]) {
      const positions: number[] = [0, 0, 0];
      const indices: number[] = [];
      function seat(x: number, lateral: number): void {
        const v: number = positions.length / 3;
        positions.push(x, 0, lateral, x, 0.0001, lateral, x, 0, lateral + 0.0001);
        indices.push(v, v + 1, v + 2);
      }
      seat(0.0008, 0.00075);
      seat(0.0004, z);
      const first: number = positions.length;
      for (let i: number = 0; i < count; ++i) seat(0.006, i % 2 ? 0.00075 : 0.006);
      let reads: number = 0;
      for (let i: number = first; i < positions.length; ++i) {
        const value: number = positions[i]!;
        Object.defineProperty(positions, i, { get: (): number => { ++reads; return value; } });
      }
      const anchor = prepareHumanLashAnchor({ positions, indices }, [0], 0.008);
      reads = 0;
      assert.deepEqual(anchor([0, 0, 0.00075]), {
        corners: [4, 5, 6], weights: [1, 0, 0], point: [0.0004, 0, z],
      });
      assert.equal(reads, 0);
    }
});
