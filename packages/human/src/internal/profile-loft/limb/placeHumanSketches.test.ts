import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanSketches } from "./placeHumanSketches";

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
