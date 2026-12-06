import { AutoMovieEngineSequence } from "@automovie/engine";
import type {
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieSampledChannel,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

const SLIDE: IAutoMovieChannel = {
  kind: "node",
  node: "door",
  path: "translation",
};

const TURN: IAutoMovieChannel = {
  kind: "node",
  node: "door",
  path: "rotation",
};

/**
 * Prepare a clip sequence that binds each channel to its latest started track.
 *
 * Scenarios:
 *
 * 1. Both channels are absent at negative seconds and before their first keys.
 * 2. Translation starts at 0.05 s and stays present when rotation starts at
 *    0.1 s. The single rotation key stays at identity.
 * 3. The replacement starts at 0.2 s and changes again at its stored 0.25 s
 *    knot. The 0.3 s repeat seam selects its first value even though the
 *    final value is authored at that same second.
 * 4. Out-of-order reads recover the earlier track and pre-start absence.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names pre-start absence, channel independence, exact knots and the repeat seam.
 * @evidence contracts/development/testing.md#behavioral-verification Samples a prepared sequence with overlapping translation tracks and one rotation track at signed and out-of-order seconds.
 * @evidence contracts/development/testing.md#independent-expectations The first translation holds 1 until the later track starts. That clip's 0.3 s seam folds to its opening state, which holds the first authored value 10. At 0.4 s the earlier clip's second knot cannot displace the latest track.
 */
export function test_engine_resolve_sample_clip(): void {
  const original: IAutoMovieClip = {
    id: "original",
    name: null,
    duration: 1,
    loop: "none",
    tracks: [
      slide([0.05, 0.4], [1, 2]),
      {
        channel: TURN,
        interpolation: "linear",
        times: [0.1],
        values: [0, 0, 0, 1],
      },
    ],
  };
  const replacement: IAutoMovieClip = {
    id: "replacement",
    name: null,
    duration: 0.3,
    loop: "repeat",
    tracks: [slide([0.2, 0.25, 0.3], [10, 20, 30])],
  };
  const sequence: AutoMovieEngineSequence.ISampleClipSequence =
    AutoMovieEngineSequence.prepareSampleClipSequence([original, replacement]);
  TestValidator.equals("channel order", sequence.keys, [
    "node:door:translation",
    "node:door:rotation",
  ]);
  for (const [second, x, rotation] of [
    [-0.01, undefined, false],
    [0.05, 1, false],
    [0.29999999999999993, 20, true],
    [0.3, 10, true],
    [0.4, 10, true],
    [0.075, 1, false],
    [0.049, undefined, false],
    [0.1, 1, true],
    [0.2, 10, true],
    [0.24999999999999997, 10, true],
    [0.25, 20, true],
  ] as const) {
    const [translation, turn]: (IAutoMovieSampledChannel | undefined)[] =
      sequence.sample(second);
    TestValidator.predicate(
      `translation and rotation at ${second} s`,
      (x === undefined
        ? translation === undefined
        : translation !== undefined &&
          translation.value.length === 3 &&
          translation.value[0] === x &&
          translation.value[1] === 0 &&
          translation.value[2] === 0) &&
        (rotation
          ? turn !== undefined &&
            turn.value.length === 4 &&
            Math.hypot(...turn.value.slice(0, 3)) === 0 &&
            nclose(turn.value[3]!, 1, 0)
          : turn === undefined),
    );
  }
}

function slide(times: number[], x: number[]): IAutoMovieTrack {
  return {
    channel: SLIDE,
    times,
    values: x.flatMap((value: number): number[] => [value, 0, 0]),
    interpolation: "step",
  };
}
