import assert from "node:assert/strict";
import { test } from "vitest";

import { resolveSmoothVertices } from "./resolveSmoothVertices";

const up: number[] = [0, 1, 0];
const side: number[] = [1, 0, 0];
const front: number[] = [0, 0, 1];
/** Six vertices on one point and a seventh elsewhere with the same normal. */
const positions: number[] = [...Array.from({ length: 6 }, (): number[] => [1, 2, 3]).flat(), 4, 5, 6];

test("copies of a point join where their normals agree", (): void => {
  const normals: number[] = [up, side, up, front, side, front, up].flat();
  assert.deepEqual([...resolveSmoothVertices({ positions, normals })], [0, 1, 0, 3, 1, 3, 6]);
});

test("rounding does not part copies, and a slight edge does", (): void => {
  const tilt = (by: number): number[] => [Math.sin(by), Math.cos(by), 0];
  const normals: number[] = [up, tilt(1e-7), tilt(0.01), up, up, up, up].flat();
  assert.deepEqual([...resolveSmoothVertices({ positions, normals })], [0, 0, 2, 0, 0, 0, 6]);
});

test("a mesh without normals joins nothing", (): void => {
  assert.deepEqual([...resolveSmoothVertices({ positions, normals: null })], [0, 1, 2, 3, 4, 5, 6]);
});

test("a normal that changes on one copy of a seam parts that point alone, and its return joins it again", (): void => {
  // Two points of a texture seam with two copies each.
  const seam: number[] = [1, 2, 3, 1, 2, 3, 4, 5, 6, 4, 5, 6];
  const groupsOf = (...normals: number[][]): number[] =>
    [...resolveSmoothVertices({ positions: seam, normals: normals.flat() })];
  assert.deepEqual(groupsOf(up, up, up, up), [0, 0, 2, 2]);
  assert.deepEqual(groupsOf(up, side, up, up), [0, 1, 2, 2]);
  assert.deepEqual(groupsOf(side, up, up, up), [0, 1, 2, 2]);
  assert.deepEqual(groupsOf(side, side, up, up), [0, 0, 2, 2]);
  assert.deepEqual(groupsOf(up, up, up, up), [0, 0, 2, 2]);
});

test("a chain of slightly turned normals joins only what agrees with the first one of a group", (): void => {
  // Neighbours in the chain part by 0.8e-6 and its ends by 1.6e-6. Copies agree up to 1e-6.
  const groupsOf = (turns: readonly number[]): number[] => [...resolveSmoothVertices({
    positions: positions.slice(0, 9), normals: turns.flatMap((by) => [Math.sin(by), Math.cos(by), 0]),
  })];
  assert.deepEqual(groupsOf([0, 0.8e-6, 1.6e-6]), [0, 0, 2]);
  assert.deepEqual(groupsOf([0.8e-6, 0, 1.6e-6]), [0, 0, 0]);
  assert.deepEqual(groupsOf([0, 1.6e-6, 0.8e-6]), [0, 1, 0]);
});
