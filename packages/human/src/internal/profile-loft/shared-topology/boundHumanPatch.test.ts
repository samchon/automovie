import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundHumanPatch } from "./boundHumanPatch";
import { mapHumanTrunkBearings } from "./mapHumanTrunkBearings";
import { placeHumanRails } from "./placeHumanRails";
import { transportHumanColumns } from "./transportHumanColumns";

test("a hidden bend and a straight overlong diagonal both require subdivision", () => {
  // In a 12 by 5 cell the two axis lengths meet at a 13 mm diagonal.
  const rectangle = Array.from({ length: 16 }, (_, i): AutoMovieVector3Tuple =>
    [4 * (i % 4), Math.floor(i / 4) * 5 / 3, 0]);
  assert.equal(boundHumanPatch(rectangle, 0.1, 12, 0).unresolved, 1);
  const flat = boundHumanPatch(rectangle, 0.1, 12, 1);
  assert.equal(flat.depth, 1);
  assert.equal(flat.unresolved, 0);
  const bend = rectangle.map(([x, y]): AutoMovieVector3Tuple => [x, y, x === 4 || x === 8 ? 2 : 0]);
  const coarse = boundHumanPatch(bend, 0.1, 20, 0);
  assert.ok(coarse.error >= 1.5);
  assert.equal(coarse.unresolved, 1);
  const refined = boundHumanPatch(bend, 0.1, 20, 6);
  assert.equal(refined.unresolved, 0);
  assert.ok(refined.error <= 0.1);
  // The same positions at either end can hide a reversal in the middle.
  const fold = rectangle.map(([x, y]): AutoMovieVector3Tuple =>
    [x === 4 ? 16 : x === 8 ? -4 : x, y, 0]);
  assert.ok(boundHumanPatch(fold, 0.1, 20, 4).unresolved > 0);
});

test("irregular trunk columns preserve nape, sides and throat through a periodic turn", () => {
  const bearings = [-90, -45, 0, 10, 15, 45, 90];
  const columns = mapHumanTrunkBearings({
    detail: 1, bearings,
    rows: [Array.from({ length: 12 }, (): AutoMovieVector3Tuple => [0, 0, 0])],
  }, 8);
  assert.deepEqual(Array.from(columns), [0, 1, 2, 5, 6, 7, 10, 11]);
  const travel = transportHumanColumns(Float64Array.of(0, 1, 2, 3), Float64Array.of(1.9, 3.1, 0, 1), 4);
  assert.ok(Math.abs(travel[0]! - 1.9) < 1e-12 && Math.abs(travel[1]! - 2.1) < 1e-12);
  assert.equal(travel[3], 2);
});

test("the crest stays at one physical station when extra drawings appear on either side", () => {
  const marks = [[0, 0.86], [3, 0.93], [4, 1.04], [6, 1.18]] as const;
  for (const places of [[0.86, 1.18], [0.85, 0.9, 0.94, 1, 1.04, 1.18]]) {
    const rows = placeHumanRails(places, marks);
    for (const [i, place] of marks) {
      const j = Math.floor(rows[i]!);
      const actual = places[j]! + (rows[i]! - j) * ((places[j + 1] ?? places[j]!) - places[j]!);
      assert.ok(Math.abs(actual - place) < 1e-12);
    }
  }
});
