import { AutoMovieEngineSequence } from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieSampledChannel,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Sample adjacent equal and distinct key clocks from prepared clips.
 *
 * Scenarios:
 *
 * 1. Equal clocks carry independent STEP and LINEAR values through exact keys,
 *    off-grid reads and the repeat seam. An adjacent clock with the same first
 *    and last time but different interior times changes at its own keys.
 * 2. Out-of-order reads and mutation of authored inputs or sampled output keep
 *    the stored times and values intact. The sequence also respects its raw
 *    shot-time rule before each track's first key.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names exact keys, interior clock differences, the repeat seam and prepared snapshot ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises both prepared clip entry points with two equal time arrays and one nearby clock, changes the input arrays after preparation and modifies a returned sample between reads.
 * @evidence contracts/development/testing.md#independent-expectations Translation uses the authored integer-second values 1, 2, 3 and 4, with the repeat seam returning 1. The linear channel gives twice the folded local time, and the third track steps first at 1.5 seconds. Negative shot time selects no track.
 */
export function test_engine_resolve_sample_clip_shared_clock(): void {
  const times: number[] = [0, 1, 2, 3];
  const stepped: IAutoMovieTrack = track("door", times, [1, 2, 3, 4], "step");
  const linear: IAutoMovieTrack = track(
    "drift",
    times.slice(),
    [0, 2, 4, 6],
    "linear",
  );
  const offset: IAutoMovieTrack = track(
    "offset",
    [0.25, 1.5, 2.5, 3],
    [10, 20, 30, 40],
    "step",
  );
  const clip: IAutoMovieClip = {
    id: "clocks",
    name: null,
    duration: 3,
    loop: "repeat",
    tracks: [stepped, linear, offset],
  };
  const local: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip(clip);
  const sequence: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence([clip]);
  times[1] = 1.25;
  linear.times[1] = 1.25;
  stepped.values[3] = 100;

  for (const [name, sample] of [
    ["clip", local.sample],
    ["sequence", sequence.sample],
  ] as const) {
    const changed: IAutoMovieSampledChannel = sample(1)[0]!;
    changed.value[0] = 100;
    for (const [second, expected] of [
      [2.25, [3, 4.5, 20]],
      [1, [2, 2, 10]],
      [3, [1, 0, 10]],
      [1.5, [2, 3, 20]],
      [0.75, [1, 1.5, 10]],
      [2.5, [3, 5, 30]],
    ] as const) {
      const actual: (IAutoMovieSampledChannel | undefined)[] = sample(second);
      TestValidator.predicate(
        `${name} channel values at ${second} s`,
        actual.length === expected.length &&
          expected.every((x: number, i: number): boolean => {
            const value: number[] | undefined = actual[i]?.value;
            return (
              value?.length === 3 &&
              nclose(value[0]!, x, 0) &&
              nclose(value[1]!, 0, 0) &&
              nclose(value[2]!, 0, 0)
            );
          }),
      );
    }
    TestValidator.predicate(
      `${name} returns a fresh channel record`,
      sample(1)[0]!.channel !== changed.channel,
    );
  }
  TestValidator.predicate(
    "negative local time wraps to the stored clock",
    nclose(local.sample(-0.75)[0]!.value[0]!, 3, 0),
  );
  TestValidator.predicate(
    "negative shot time selects no track",
    sequence.sample(-0.75).every((hit) => hit === undefined),
  );
  const opening: (IAutoMovieSampledChannel | undefined)[] = sequence.sample(0);
  TestValidator.predicate(
    "the opening selects only tracks whose first keys have started",
    opening[0]?.value[0] === 1 &&
      opening[1]?.value[0] === 0 &&
      opening[2] === undefined,
  );
}

function track(
  node: string,
  times: number[],
  x: number[],
  interpolation: IAutoMovieTrack["interpolation"],
): IAutoMovieTrack {
  return {
    channel: { kind: "node", node, path: "translation" },
    times,
    values: x.flatMap((value: number): number[] => [value, 0, 0]),
    interpolation,
  };
}
