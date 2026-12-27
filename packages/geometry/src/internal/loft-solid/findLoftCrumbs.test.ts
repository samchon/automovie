import assert from "node:assert/strict";
import { test } from "vitest";

import { findLoftCrumbs } from "./findLoftCrumbs";

interface IPart {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
}

/** Closed box from one corner over three sides. Turned inward it bounds a pocket. */
const box = (from: readonly number[], sides: readonly number[], inward: boolean = false): IPart => {
  const positions: number[] = Array.from({ length: 8 }, (_, k) => [0, 1, 2].map((a) => from[a]! + (k >> a & 1 ? sides[a]! : 0))).flat();
  const quads: readonly (readonly number[])[] = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]];
  const faces: number[] = quads.flatMap(([a, b, c, d]) => [a!, b!, c!, a!, c!, d!]);
  return { positions, indices: inward ? faces.reverse() : faces };
};

/** Which of the parts, whose cells are one wide, come out as crumbs. */
const crumbsOf = (...parts: readonly IPart[]): number[] => {
  const positions: number[] = parts.flatMap((part) => [...part.positions]);
  const indices: number[] = parts.flatMap((part, i) => part.indices.map((id) => id + 8 * i));
  return findLoftCrumbs({ positions, indices, cells: positions.slice(positions.length * 2 / 3).map(() => 1) })
    .map((ids) => {
      assert.equal(ids.length, 8);
      return Math.floor(ids[0]! / 8);
    });
};

const BODY: IPart = box([-10, -10, -10], [20, 20, 20]);

test("a closed piece below a cell along every axis is a crumb, alone or beside a body", () => {
  assert.deepEqual(crumbsOf(box([0, 0, 0], [0.9, 0.9, 0.9])), [0]);
  assert.deepEqual(crumbsOf(BODY, box([20, 0, 0], [0.9, 0.2, 0.9])), [1]);
});

test("a thin body that reaches over a cell keeps its faces", () => {
  assert.deepEqual(crumbsOf(box([0, 0, 0], [5, 5, 0.01])), []);
  assert.deepEqual(crumbsOf(BODY, box([20, 0, 0], [1.1, 0.1, 0.1])), []);
});

test("a sealed pocket is a crumb until a ball of half the diagonal of a cell fits into it", () => {
  // The largest ball in a long duct of side s has the radius s / 2, against half of the root of three.
  assert.deepEqual(crumbsOf(BODY, box([-5, 0, 0], [8, 0.4, 0.4], true)), [1]);
  assert.deepEqual(crumbsOf(BODY, box([-5, 0, 0], [8, 8, 0.4], true)), [1]);
  assert.deepEqual(crumbsOf(BODY, box([-5, -5, -5], [6, 6, 6], true)), []);
  // The same duct outside is a wire that somebody drew.
  assert.deepEqual(crumbsOf(BODY, box([20, 0, 0], [8, 0.4, 0.4])), []);
});
