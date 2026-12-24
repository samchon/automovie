import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { partitionScoreBeats } from "./partitionScoreBeats";

test("counts every bar whole for each meter up to 32 counts", (): void => {
  for (const denominator of [1, 2, 4, 8, 16, 32])
    for (let numerator: number = 1; numerator <= 32; ++numerator) {
      const { beats } = partitionScoreBeats(numerator, denominator, null, null, []);
      assert.equal(
        beats.reduce((sum: number, count: number): number => sum + count, 0),
        numerator,
      );
      const compound: boolean = numerator % 3 === 0 && denominator >= 8;
      assert.equal(beats.length, compound ? numerator / 3 : numerator);
    }
});

test("takes written groups and the author's choice, and marks what the meter leaves open", (): void => {
  assert.deepEqual(partitionScoreBeats(7, 8, [2, 2, 3], null, []).beats, [2, 2, 3]);
  const open = partitionScoreBeats(6, 4, null, null, []);
  assert.deepEqual([open.beats.length, open.ambiguous], [6, true]);
  const chosen = partitionScoreBeats(6, 4, null, "compound", []);
  assert.deepEqual([chosen.beats, chosen.ambiguous], [[3, 3], false]);
  assert.equal(partitionScoreBeats(6, 8, null, "simple", []).beats.length, 6);
  assert.equal(partitionScoreBeats(3, 4, null, null, []).ambiguous, false);
  // Four counts make no group of three, so the choice gives way to simple beats.
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  assert.deepEqual(partitionScoreBeats(4, 4, null, "compound", findings).beats, [1, 1, 1, 1]);
  assert.deepEqual(findings.map(({ path }): string => path), ["grouping"]);
});
