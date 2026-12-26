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
