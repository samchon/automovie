import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanSkinContours } from "./prepareHumanSkinContours";

test("bridges joined in reverse keep both contours and their original face and point order", (): void => {
  for (const size of [32, 64]) {
    // Each fan begins with separate pairs of rim points. Joining the last pair to the
    // one before it, and so on, leaves the longest path to the first point.
    const positions: number[] = [];
    const indices: number[] = [];
    for (const z of [0, 1]) {
      const tip: number = positions.length / 3;
      positions.push(0, -1, z);
      for (let i: number = 0; i < size; ++i) positions.push(i, 0, z);
      const connect = (i: number): void => { indices.push(tip, tip + 1 + i, tip + 2 + i); };
      for (let i: number = 0; i < size; i += 2) connect(i);
      for (let i: number = size - 3; i >= 1; i -= 2) connect(i);
    }
    const cut = prepareHumanSkinContours({ positions, indices });
    const normal = { x: 0, y: 1, z: 0 };
    assert.deepEqual(cut(normal, normal), []);
    const contours = cut({ x: 0, y: 0, z: 0 }, normal);
    assert.equal(contours.length, 2);
    for (const [z, contour] of contours.entries()) {
      assert.deepEqual(contour.points, Array.from({ length: size }, (_, x) => ({ x, y: 0, z })));
      assert.deepEqual(contour.faces, Array.from({ length: size - 1 }, (_, i) => z * (size - 1) + i));
      assert.deepEqual(contour.chords, Array.from({ length: size - 1 }, (_, i) => {
        const first: number = i < size / 2 ? 2 * i : 2 * (size - i) - 3;
        return [first, first + 1];
      }));
    }
  }
});
