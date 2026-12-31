import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISkinHoldRule } from "./ISkinHoldRule";
import { listHeldVertices } from "./listHeldVertices";

const piece = (y: number) => ({ from: { x: 0, y, z: 0 }, to: { x: 0, y: y + 1, z: 0 } });
const BONES = [
  { joint: "post", pieces: [piece(0)] },
  { joint: "postTwist", pieces: [piece(0)] },
  { joint: "boom", pieces: [piece(1)] },
];

/** The listed vertices of a skin with one row of shares for post, its twist, boom and hook. */
const list = (rows: number[][], rule?: ISkinHoldRule) => listHeldVertices(
  { joints: ["post", "postTwist", "boom", "hook"], influences: 4, boneIndices: rows.flatMap(() => [0, 1, 2, 3]), weights: rows.flat() },
  BONES,
  rule,
);

test("a vertex counts by the bones that move it, and the helpers of one bone are one", (): void => {
  assert.deepEqual(list([[1, 0, 0, 0], [0.5, 0.5, 0, 0], [0.5, 0, 0.5, 0], [0, 0, 0, 1]]), [{ vertex: 2, share: 1 }]);
});

test("a joint without pieces is a bone of its own, and two of them hold nothing", (): void => {
  assert.deepEqual(list([[0.5, 0, 0, 0.5]]), [{ vertex: 0, share: 1 }]);
  assert.deepEqual(listHeldVertices(
    { joints: ["hook", "chain"], influences: 2, boneIndices: [0, 1], weights: [0.5, 0.5] }, BONES,
  ), []);
});

test("the way back sets in between the two stated shares of a second bone, and at once without them", (): void => {
  const rule: ISkinHoldRule = { alone: 0.01, whole: 0.05 };
  const [little] = list([[0.97, 0, 0.03, 0]], rule);
  assert.ok(Math.abs(little!.share - 0.5) < 1e-9);
  assert.deepEqual(list([[0.995, 0, 0.005, 0]], rule), []);
  assert.deepEqual(list([[0.94, 0, 0.06, 0]], rule), [{ vertex: 0, share: 1 }]);
  assert.deepEqual(list([[0.995, 0, 0.005, 0]]), [{ vertex: 0, share: 1 }]);
});
