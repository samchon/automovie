import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanJoinProbe } from "./prepareHumanJoinProbe";
import { readHumanJoinChange } from "./readHumanJoinChange";

test("a vertex outside the saved neighbourhood bounds the old distance only on the same skin", (): void => {
  const net: Parameters<typeof readHumanJoinChange>[0] = {
    parts: ["trunk", "leg", "leg.right"],
    owners: Int32Array.of(0, 2, 1),
    starts: Uint32Array.of(0, 2, 3, 5),
    near: Int32Array.of(0, 1, 2, 1, 0),
  };
  const cut: Parameters<typeof readHumanJoinChange>[1] = {
    positions: Float64Array.of(0, 0, 0, -7, 1, 2, 8, 1, 2),
    normals: Float64Array.of(0, 0, 1, -1, 0, 0, 1, 0, 0),
  };
  const carried: typeof cut = {
    positions: Float64Array.of(0, 0, 0, -4, 5, 2, 8, 1, 2),
    normals: Float64Array.of(0, 0, 1, 0, 1, 0, 1, 0, 0),
  };
  const hit: Parameters<typeof readHumanJoinChange>[3] = {
    vertex: 1, other: 1, unchanged: true, originalReach: 10, distance: 8, reach: 11,
    original: { triangle: 9, distance: 12, radius: 4, reach: 9 },
  };
  const change: ReturnType<typeof readHumanJoinChange> = readHumanJoinChange(net, cut, carried, hit);
  assert.deepEqual(change.pair, ["leg", "leg.right"]);
  assert.equal(change.near, false);
  assert.deepEqual(change.margins, { before: 3, after: -3, movedOnly: -1, reachOnly: 1 });
  // The same movement cannot explain a candidate when the old radius is smaller.
  const wider = readHumanJoinChange(net, cut, carried, {
    ...hit, reach: 13, original: { triangle: 9, distance: 12, radius: 2, reach: 7 },
  });
  assert.deepEqual(wider.margins, { before: 5, after: -5, movedOnly: 1, reachOnly: -1 });
  assert.deepEqual(change.cut, { point: [-7, 1, 2], normal: [-1, 0, 0] });
  assert.deepEqual(change.carried, { point: [-4, 5, 2], normal: [0, 1, 0] });
  // The 3-4-5 displacement gives 3 to 13 mm. The original search excludes the first 10 mm.
  // Allow one binary64 rounding of each exact length.
  assert.ok(nclose(change.travel, 5, 5 * Number.EPSILON));
  assert.ok(change.originalDistanceBounds && nclose(change.originalDistanceBounds[0], 10, 10 * Number.EPSILON));
  assert.ok(nclose(change.originalDistanceBounds[1], 13, 13 * Number.EPSILON));
  // Another candidate at that vertex can contradict its original search.
  // Preserve the contradiction instead of widening the interval.
  const outside: typeof change = readHumanJoinChange(net, cut, carried, { ...hit, other: 0, originalReach: 14 });
  assert.deepEqual(outside.pair, ["trunk", "leg.right"]);
  assert.ok(outside.originalDistanceBounds && outside.originalDistanceBounds[0] > outside.originalDistanceBounds[1]);
  // An unchanged vertex does not fix the distance to a part that moved.
  const known: typeof change = readHumanJoinChange(net, cut, carried, {
    ...hit, vertex: 2, other: 0, unchanged: false, originalReach: null,
  });
  assert.equal(known.near, true);
  assert.deepEqual(known.pair, ["trunk", "leg"]);
  assert.equal(known.originalDistanceBounds, null);
  assert.equal(known.margins, null);
});

test("the cut and its reflection distinguish proximity from a point inside the other part", (): void => {
  const sketch: AutoMovieGeometryLoftAssembly.ISketch = {
    detail: 0.5,
    start: [8, -4, 0], end: [8, 4, 0],
    rows: [-2, 0, 2].map((y) => [[10, y, 0], [8, y, 2], [6, y, 0], [8, y, -2]]),
  };
  const right = AutoMovieGeometryLoftAssembly.reflection({ point: [0, 0, 0], normal: [1, 0, 0] });
  const probe = prepareHumanJoinProbe({
    type: "union", radius: 0,
    children: [
      { type: "part", name: "digit", sketch },
      { type: "part", name: "digit.right", sketch, places: [right] },
    ],
  });
  for (const side of [-1, 1]) {
    const part = side < 0 ? "digit.right" : "digit";
    assert.ok(probe(part, [8 * side, 0, 0]) < 0);
    assert.ok(probe(part, [-8 * side, 0, 0]) > 0);
    assert.ok(probe(part, [11 * side, 0, 0]) > 0);
  }
});
