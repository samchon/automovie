import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanHeadLookup } from "./prepareHumanHeadLookup";

test.each(["front", "side"] as const)("the %s lookup shares only the initial tangent at each occupied node", (view) => {
  let reads = 0;
  const prepare = (offset: number) => prepareHumanHeadLookup((p, turn): AutoMovieVector3Tuple => {
    ++reads;
    const up = 100 * p;
    const depth = offset + up + 2 * turn;
    return view === "front" ? [up, turn, depth] : [depth, up, turn];
  }, view);
  const lookup = prepare(0);
  const shifted = prepare(10);
  assert.equal(reads, 0);
  const origin = view === "front" ? 110 : 100;
  const read = (turn: number) => lookup(origin + 0.5, turn);
  const first = read(0.5);
  assert.ok(Math.abs(first - origin - 1.5) < 1e-9);
  for (const visits of [8, 16]) {
    const start: number = reads;
    for (let i = 0; i < visits; ++i) {
      const turn = (i % 2 ? 1 : -1) * (i + 1) / visits;
      assert.ok(Math.abs(read(turn) - origin - 0.5 - 2 * turn) < 1e-9);
    }
    // A plane takes one step from the original tangent, even when
    // the previous target lay on the other side of the node.
    assert.equal(reads - start, visits);
  }
  const before = reads;
  assert.ok(Math.abs(read(4.5) - origin - 9.5) < 1e-9);
  assert.equal(reads - before, 3); // Two differences and one step at a new node.
  assert.ok(Math.abs(shifted(origin + 0.5, 0.5) - first - 10) < 1e-9);
  const again = reads;
  assert.equal(read(0.5), first);
  assert.equal(reads - again, 1);
});
