import type { IAutoMovieMotionHumanDanceBeats } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { prepareDanceBeatProgress } from "./prepareDanceBeatProgress";

test("inverts each unequal cue span and uses the mean period outside the cue list", (): void => {
  const cues: readonly number[] = [0.5, 1.5, 4.5];
  const requested: number[] = [];
  const beats: IAutoMovieMotionHumanDanceBeats = {
    period: 2,
    lead: 0.5,
    count: cues.length,
    at(beat: number): number {
      requested.push(beat);
      return cues[beat - 1]!;
    },
  };
  const progress: (seconds: number) => number = prepareDanceBeatProgress(beats);

  const seconds: readonly number[] = [5.5, 3, 1, 1.5, -0.5, 4.5];
  const expected: readonly number[] = [2.5, 1.5, 0.5, 1, -0.5, 2];
  assert.deepEqual(seconds.map(progress), expected);
  assert.deepEqual(requested, [1, 2, 3]);
});

test("extends one cue in both directions using its free tempo", (): void => {
  const beats: IAutoMovieMotionHumanDanceBeats = {
    period: 0.25,
    lead: 1.5,
    count: 1,
    at: (beat: number): number => 1.5 + (beat - 1) * 0.25,
  };
  const progress: (seconds: number) => number = prepareDanceBeatProgress(beats);

  assert.deepEqual([1.375, 1.5, 1.625].map(progress), [-0.5, 0, 0.5]);
});
