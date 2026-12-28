import assert from "node:assert/strict";
import { test } from "vitest";

import { drawHumanTube } from "./drawHumanTube";
import { placeHumanSketches } from "./placeHumanSketches";

test("the foot keeps each fitted caliper between steps without redrawing its row", (): void => {
  const reads: number[] = [];
  const tube: Parameters<typeof drawHumanTube>[0] = {
    reach: { from: -0.42, to: 1.17, root: -0.42, depth: 0 },
    at(place, turn) {
      reads.push(place);
      return [turn, place * 100, place === 0.94 ? 1 : 0];
    },
  };
  const turns = [0, 90, 180, 270];
  const tapes = [-0.043, 0.94];
  const { places, rows } = drawHumanTube(tube, turns, 9, 2.8, tube.at, tapes);
  assert.ok(places && places.length === rows.length);
  for (const tape of tapes) {
    assert.equal(reads.filter((place) => place === tape).length, turns.length);
    assert.equal(rows[places.indexOf(tape)]![0]![1], tape * 100);
  }
  assert.equal(rows[places.indexOf(0.94)]![0]![2], 1);
});

test("a sketch chosen just before a long step uses the section already drawn there", (): void => {
  const turns: number[] = [0, 90, 180, 270];
  const reads: number[] = [];
  const tube: Parameters<typeof placeHumanSketches>[0] = {
    reach: { from: 0, to: 0.05, root: 0, depth: 0 },
    at(place, turn) {
      reads.push(place);
      return [turn, place * 100, 0];
    },
  };
  for (const [step, expected] of [
    [2.5, [0, 0.02, 0.04, 0.05]],
    [0.5, [0, 0.01, 0.02, 0.03, 0.04, 0.05]],
    [6, [0, 0.05]],
  ] as const) {
    reads.length = 0;
    assert.deepEqual(placeHumanSketches(tube, turns, step), expected);
    assert.deepEqual(reads, [0, 0.01, 0.02, 0.03, 0.04, 0.05].flatMap((place) => turns.map(() => place)));
  }
});

// 1.64 + 22 * 0.01 is one rounding less than 1.86. Two sketches there have no direction between them, and the skin tears.
test.each([[1.64, 1.86], [1.42, 1.6], [1, 1.29], [0, 0.0503]] as const)(
  "no two sketches from %s to %s lie nearer than half a step of the search",
  (from, to): void => {
    const places = placeHumanSketches(
      { reach: { from, to, root: from, depth: 0 }, at: (place, turn) => [turn, place * 100, 0] },
      [0, 90],
      0.5,
    );
    assert.equal(places[0], from);
    assert.equal(places.at(-1), to);
    for (let i = 1; i < places.length; ++i)
      assert.ok(places[i]! - places[i - 1]! >= 0.0049, `${places[i - 1]} and ${places[i]}`);
  },
);

test.each([4, 8])("the selected rows share their endpoint across %s samples", (n): void => {
  const reads: number[] = [];
  const kept: number[] = [];
  const tube: Parameters<typeof placeHumanSketches>[0] = {
    reach: { from: 0, to: n / 100, root: 0, depth: 0 },
    at(place, turn) {
      reads.push(place);
      return [turn, place, 0];
    },
  };
  let last: Parameters<typeof placeHumanSketches>[5];
  for (const [a, b] of [[0, n / 200], [n / 200, n / 100]] as const)
    placeHumanSketches(tube, [0, 90], 1, [a, b], (place, row) => {
      assert.equal(row[0]![1], place);
      if (row !== last) kept.push(place);
      last = row;
    }, last);
  assert.deepEqual(kept, [0, n / 200, n / 100]);
  assert.equal(reads.length, 2 * (n + 1));
});
