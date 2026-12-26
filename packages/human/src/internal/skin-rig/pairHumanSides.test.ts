import assert from "node:assert/strict";
import { test } from "vitest";

import { matchHumanShapes } from "./matchHumanShapes";
import { pairHumanSides } from "./pairHumanSides";
import { reflectHumanShape } from "./reflectHumanShape";

// Two squares beside the median plane, which they share: 0 and 1 on it, 2 and 3 on the right, 4 and 5 on the left.
const POSITIONS: readonly number[] = [
  0.1, 0, 0, 0.1, 1, 0,
  0.1, 0, 0.7, 0.1, 1, 0.7,
  0.1, 1, -0.7, 0.1, 0, -0.7,
];
const RIGHT: readonly number[] = [0, 2, 3, 0, 3, 1];
const LEFT: readonly number[] = [0, 4, 5, 0, 1, 4];

test("two vertices are a pair when their places and the faces round them are reflections", (): void => {
  assert.deepEqual([...pairHumanSides(POSITIONS, [...RIGHT, ...LEFT])], [0, 1, 5, 4, 3, 2]);
  // The left square is cut along its other diagonal, which leaves none of its corners a pair.
  assert.deepEqual([...pairHumanSides(POSITIONS, [...RIGHT, 0, 1, 5, 1, 4, 5])], [0, 1, -1, -1, -1, -1]);
  // Two vertices at one place leave open which of them is the pair.
  assert.deepEqual([...pairHumanSides([...POSITIONS, 0.1, 0, -0.7], [...RIGHT, ...LEFT])], [0, 1, -1, 4, 3, -1, -1]);
});

test("a shape is reflected by rising vertex and matches its reflection alone", (): void => {
  const partners: Int32Array = Int32Array.of(0, 1, 5, 4, 3, 2);
  const shape = { indices: [2, 3], positions: [1, 2, 3, 4, 5, 6], normals: [0, 0, 1, 0, 1, 0] };
  const across = reflectHumanShape(shape, partners)!;
  assert.deepEqual(across, { indices: [4, 5], positions: [4, 5, -6, 1, 2, -3], normals: [0, 1, -0, 0, 0, -1] });
  assert.equal(reflectHumanShape(shape, Int32Array.of(0, 1, -1, 4, 3, -1)), undefined);

  assert.ok(matchHumanShapes(shape, across, partners, 0.1));
  // A row that one side alone stores may hold twice what is dropped, and no more.
  const lone = (shift: number) => ({ indices: [...across.indices, 0], positions: [...across.positions, 0, shift, 0] });
  assert.ok(matchHumanShapes(shape, lone(0.19), partners, 0.1));
  assert.ok(!matchHumanShapes(shape, lone(0.21), partners, 0.1));
  assert.ok(!matchHumanShapes(shape, { ...across, positions: [4, 5, -6, 1, 2, 3] }, partners, 0.1));
});
