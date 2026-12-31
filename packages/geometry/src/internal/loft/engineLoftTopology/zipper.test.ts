import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { zipper } from "./zipper";

const third: number = (2 * Math.PI) / 3;

describe("zipper", () => {
  test("stitches equal rings into alternating triangles that close the cycle", () => {
    const indices: number[] = [];
    zipper(indices, [0, 1, 2], [0, third, 2 * third], [3, 4, 5], [0, third, 2 * third]);
    // At equal phases the lower ring advances first.
    assert.deepEqual(indices, [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3]);
  });

  test("emits one triangle per vertex of either ring and uses every vertex", () => {
    const indices: number[] = [];
    const upper: number[] = [3, 4, 5, 6, 7];
    zipper(
      indices,
      [0, 1, 2],
      [0.1, 0.1 + third, 0.1 + 2 * third],
      upper,
      upper.map((_: number, k: number): number => (2 * Math.PI * k) / 5),
    );
    assert.equal(indices.length / 3, 3 + 5);
    assert.deepEqual(
      [...new Set(indices)].sort((a: number, b: number): number => a - b),
      [0, 1, 2, 3, 4, 5, 6, 7],
    );
  });

  test("rotates a ring given from a later phase onto the same stitching", () => {
    const shifted: number[] = [];
    zipper(shifted, [1, 2, 0], [third, 2 * third, 0], [3, 4, 5], [0, third, 2 * third]);
    const plain: number[] = [];
    zipper(plain, [0, 1, 2], [0, third, 2 * third], [3, 4, 5], [0, third, 2 * third]);
    assert.deepEqual(shifted, plain);
  });

  test("closes a ring onto a ring of one vertex with a fan", () => {
    // The step of the single vertex onto itself would repeat an index.
    const below: number[] = [];
    zipper(below, [9], [0.3], [0, 1, 2], [0, third, 2 * third]);
    assert.deepEqual(below, [9, 0, 1, 9, 1, 2, 9, 2, 0]);
    const above: number[] = [];
    zipper(above, [0, 1, 2], [0, third, 2 * third], [9], [0.3]);
    assert.deepEqual(above, [0, 9, 1, 1, 9, 2, 2, 9, 0]);
  });
});
