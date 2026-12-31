import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IScoreTempoMap } from "./IScoreTempoMap";
import { prepareScoreTempoMap } from "./prepareScoreTempoMap";

describe("prepareScoreTempoMap", (): void => {
  // At 480 ticks a quarter note: two quarters of 0.5 s to tick 960 (1 s), two
  // of 0.25 s to tick 1920 (1.5 s), then quarters of 1 s.
  const changes = [
    { tick: 0, secondsPerQuarter: 0.5 },
    { tick: 960, secondsPerQuarter: 0.25 },
    { tick: 1920, secondsPerQuarter: 1 },
  ];
  const expected: readonly (readonly [tick: number, second: number])[] = [
    [0, 0],
    [480, 0.5],
    [960, 1],
    [1440, 1.25],
    [1920, 1.5],
    [2400, 2.5],
  ];

  test("reads the same seconds in order, after rewinds and after jumps", (): void => {
    const map: IScoreTempoMap = prepareScoreTempoMap(480, changes);
    const order: number[] = [0, 1, 2, 3, 4, 5, 1, 5, 0, 4, 2, 2, 3, 0, 5];
    for (const index of order) {
      const [tick, second] = expected[index]!;
      assert.equal(map.seconds(tick), second, `tick ${tick}`);
    }
    assert.deepEqual(
      [1919, 1920, 959, 960, 0].map((tick: number) => map.at(tick)?.tick),
      [960, 1920, 0, 960, 0],
    );
  });

  test("answers null before the first tempo, also after a later read", (): void => {
    const map: IScoreTempoMap = prepareScoreTempoMap(480, changes.slice(1));
    assert.deepEqual(
      [0, 2400, 959, 960].map((tick: number) => map.at(tick)?.tick ?? null),
      [null, 1920, null, 960],
    );
    assert.equal(map.missing?.kind, "missingTempo");

    const empty: IScoreTempoMap = prepareScoreTempoMap(480, []);
    assert.deepEqual([empty.at(0), empty.seconds(960)], [null, null]);
  });
});
