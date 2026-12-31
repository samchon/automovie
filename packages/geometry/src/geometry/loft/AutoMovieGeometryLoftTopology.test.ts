import { AutoMovieGeometryLoftTopology } from "./AutoMovieGeometryLoftTopology";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

describe("AutoMovieGeometryLoftTopology", () => {
  test("an empty zipper leaves the prefix and the opposite phases untouched", () => {
    const indices = [7, 8, 9];
    const unread = new Proxy([0], { get() { throw new Error("unneeded phase"); } });
    AutoMovieGeometryLoftTopology.zipper(indices, [], [], [], []);
    AutoMovieGeometryLoftTopology.zipper(indices, [1], unread, [], []);
    AutoMovieGeometryLoftTopology.zipper(indices, [], [], [1], unread);
    assert.deepEqual(indices, [7, 8, 9]);
  });

  test("zips unequal rings across the seam and advances the lower ring on a tie", () => {
    const indices: number[] = [90, 91, 92];
    AutoMovieGeometryLoftTopology.zipper(
      indices,
      [2, 0, 1],
      [-Math.PI / 2, 0, Math.PI],
      [3, 4],
      [0, Math.PI],
    );
    assert.deepEqual(indices, [
      90, 91, 92,
      0, 3, 1,
      1, 3, 4,
      1, 4, 2,
      2, 4, 0,
      0, 4, 3,
    ]);
  });

  test("appends bottom and top cap fans with opposite winding", () => {
    const indices: number[] = [];
    AutoMovieGeometryLoftTopology.cap(indices, [0, 1, 2], 5, false);
    AutoMovieGeometryLoftTopology.cap(indices, [0, 1, 2], 6, true);
    assert.deepEqual(indices, [
      5, 0, 1, 5, 1, 2, 5, 2, 0,
      6, 1, 0, 6, 2, 1, 6, 0, 2,
    ]);
  });

  test("zips arbitrary ring counts and wrapped multi-turn phases into exact triangle bands", () => {
    const pairs: readonly (readonly [number, number, number])[] = [
      [3, 7, -4 * Math.PI],
      [5, 5, 0.3],
      [8, 3, 6 * Math.PI],
    ];
    for (const [m, n, shift] of pairs) {
      const lower: number[] = Array.from({ length: m }, (_: unknown, i: number): number => i);
      const upper: number[] = Array.from({ length: n }, (_: unknown, i: number): number => 100 + i);
      const lowerPhases: number[] = lower.map(
        (i: number): number => shift + (2 * Math.PI * i) / m,
      );
      const upperPhases: number[] = upper.map(
        (i: number): number => shift + 0.17 + (2 * Math.PI * (i - 100)) / n,
      );
      const indices: number[] = [];
      AutoMovieGeometryLoftTopology.zipper(
        indices,
        lower,
        lowerPhases,
        upper,
        upperPhases,
      );
      assert.equal(indices.length, 3 * (m + n));
      for (let t: number = 0; t < indices.length; t += 3) {
        const a: number = indices[t]!;
        const b: number = indices[t + 1]!;
        const c: number = indices[t + 2]!;
        assert.ok(a < 100 && b >= 100);
        assert.notEqual(a, c);
        assert.notEqual(b, c);
      }
    }

    const emptyCap: number[] = [];
    AutoMovieGeometryLoftTopology.cap(emptyCap, [], 9, true);
    assert.deepEqual(emptyCap, []);
    const quadBottom: number[] = [];
    const quadTop: number[] = [];
    AutoMovieGeometryLoftTopology.cap(quadBottom, [10, 11, 12, 13], 99, false);
    AutoMovieGeometryLoftTopology.cap(quadTop, [10, 11, 12, 13], 99, true);
    assert.equal(quadBottom.length, 12);
    assert.equal(quadTop.length, 12);
    for (let t: number = 0; t < 12; t += 3) {
      assert.equal(quadBottom[t], 99);
      assert.equal(quadTop[t], 99);
      assert.equal(quadBottom[t + 1], quadTop[t + 2]);
      assert.equal(quadBottom[t + 2], quadTop[t + 1]);
    }
  });
});
