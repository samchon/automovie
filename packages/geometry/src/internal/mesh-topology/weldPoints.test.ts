import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { meshWeldDistance } from "./meshWeldDistance";
import { weldPoints } from "./weldPoints";

describe("weldPoints", () => {
  test("numbers the first points in order and joins the points near them", () => {
    const positions: number[] = [0, 0, 0, 0.09, 0, 0, 0.2, 0, 0, 0, 0.09, -0.09, 0.11, 0, 0];
    assert.deepEqual([...weldPoints(positions, 0.1)], [0, 0, 1, 0, 1]);
  });

  test("joins two points across every border of a cell", () => {
    // A cell is 1,024 distances wide and its borders lie half a cell off zero.
    for (const cell of [-3.5, -0.5, 0.5, 7.5])
      for (const axis of [0, 1, 2]) {
        const at = (off: number): number[] =>
          [0, 1, 2].map((i: number): number => (i === axis ? 1024 * cell + off : 3));
        assert.deepEqual([...weldPoints([...at(-0.4), ...at(0.4), ...at(1.7)], 1)], [0, 0, 1]);
      }
  });

  test("keeps points apart whose coordinates are the same in another order", () => {
    assert.deepEqual([...weldPoints([1, 2, 0, 2, 1, 0, 1, 2, 0], 1e-12)], [0, 1, 0]);
  });

  test("joins only equal coordinates at distance zero", () => {
    const next: number = 1 + Number.EPSILON;
    assert.deepEqual([...weldPoints([1, 0, 0, next, 0, 0, 1, -0, 0, next, 0, -0], 0)], [0, 1, 0, 1]);
    assert.deepEqual([...weldPoints([], 0)], []);
  });

  test("finds every pair a comparison of all points finds, at any scale", () => {
    // Points on a coarse grid, each moved by less than half the distance.
    let state: number = 7;
    const next = (): number => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (const scale of [2 ** -60, 1, 2 ** 60]) {
      const spots: number[] = Array.from({ length: 900 }, (): number => Math.floor(6 * next()) - 3);
      const distance: number = 1e-3 * scale;
      const welded: Int32Array = weldPoints(
        spots.map((spot: number): number => (spot + 1e-3 * (next() - 0.5)) * scale),
        distance,
      );
      const numbers: Map<string, number> = new Map();
      for (let i: number = 0; i < welded.length; ++i) {
        const key: string = spots.slice(3 * i, 3 * i + 3).join();
        if (!numbers.has(key)) numbers.set(key, numbers.size);
        assert.equal(welded[i], numbers.get(key));
      }
    }
  });

  test("takes its distance from the largest coordinate", () => {
    assert.equal(meshWeldDistance([0, -4, 1]), 4e-12);
    assert.equal(meshWeldDistance([]), 0);
  });
});
