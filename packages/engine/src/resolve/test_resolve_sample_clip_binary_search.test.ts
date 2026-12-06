import { AutoMovieEngineSequence } from "@automovie/engine";
import type {
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieSampledChannel,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

const DT: number = 0.1;
const N: number = 240;

const TRANSLATION: IAutoMovieChannel = {
  kind: "node",
  node: "n",
  path: "translation",
};
/**
 * Check keyframe selection on a prepared 240-key translation ramp.
 *
 * Scenarios:
 *
 * 1. The translation key selects its channel after a scale track. At every
 *    segment midpoint, interior key and selected off-grid second, x equals
 *    time / DT within 1e-9 and y and z stay zero.
 * 2. Two exact interior keys return their authored vectors with zero tolerance.
 * 3. Preparation refuses equal adjacent key times.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a typed clip once, binds the translation slot by its public key and samples the dense ramp. A clip with a repeated time exercises preparation's refusal.
 * @evidence contracts/development/testing.md#independent-expectations Authored x=i at time i*DT gives x=time/DT and y=z=0. Keys 137 and 200 have literal vectors. Equal adjacent times violate strict increase. The numerical oracle checks segment results and leaves search complexity unmeasured.
 * @evidence contracts/development/common.md#meaningful-documentation Names the channel selection, sample times, numerical tolerances and adjacent-key refusal.
 */
export function test_resolve_sample_clip_binary_search(): void {
  const clip: IAutoMovieClip = rampClip();
  const { keys, sample }: AutoMovieEngineSequence.ISampleClip =
    AutoMovieEngineSequence.prepareSampleClip(clip);
  const place: number = keys.indexOf(KEY);
  TestValidator.equals("track keys in clip order", keys, ["node:n:scale", KEY]);

  function translationAt(t: number): IAutoMovieSampledChannel {
    const hit: IAutoMovieSampledChannel | undefined = sample(t)[place];
    if (hit === undefined) throw new Error(`${KEY} missing`);
    return hit;
  }

  const last: number = clip.duration;
  const queries: number[] = [];
  for (let i: number = 0; i < N - 1; ++i) queries.push((i + 0.5) * DT); // midpoints
  for (let i: number = 1; i < N - 1; ++i) queries.push(i * DT); // interior keys
  queries.push(last * 0.137, last * 0.611, last * 0.909); // off-grid

  for (const t of queries) {
    const v: number[] = translationAt(t).value;
    TestValidator.equals(
      `translation ramp at t=${t.toFixed(4)}`,
      namedFacts([
        ["x", (): boolean => nclose(v[0]!, t / DT, 1e-9)],
        ["y", (): boolean => nclose(v[1]!, 0, 0)],
        ["z", (): boolean => nclose(v[2]!, 0, 0)],
      ]),
      { x: true, y: true, z: true },
    );
  }

  const key137: IAutoMovieSampledChannel = translationAt(137 * DT);
  TestValidator.equals("sampled translation channel", key137.channel, {
    kind: "node",
    node: "n",
    path: "translation",
  });
  TestValidator.predicate(
    "exact key 137 returns x=137",
    sameValues(key137.value, [137, 0, 0]),
  );
  TestValidator.predicate(
    "exact key 200 returns x=200",
    sameValues(translationAt(200 * DT).value, [200, 0, 0]),
  );

  TestValidator.predicate(
    "equal adjacent translation key times are refused at preparation",
    throwsError(
      (): AutoMovieEngineSequence.ISampleClip =>
        AutoMovieEngineSequence.prepareSampleClip({
          ...clip,
          tracks: [
            {
              channel: TRANSLATION,
              times: [0, DT, DT],
              values: [0, 0, 0, 1, 0, 0, 2, 0, 0],
              interpolation: "linear",
            },
          ],
        }),
      [`track "${KEY}"`, "keyframe times must be strictly increasing"],
    ),
  );
}

const KEY: string = "node:n:translation";

function rampClip(): IAutoMovieClip {
  const times: number[] = [];
  const values: number[] = [];
  for (let i: number = 0; i < N; ++i) {
    times.push(i * DT);
    values.push(i, 0, 0);
  }
  const track: IAutoMovieTrack = {
    channel: TRANSLATION,
    times,
    values,
    interpolation: "linear",
  };
  return {
    id: "c",
    name: null,
    duration: times[N - 1]!,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "n", path: "scale" },
        times: [0],
        values: [1, 1, 1],
        interpolation: "step",
      },
      track,
    ],
  };
}

/** Compare array length and finite scalar values with zero absolute tolerance. */
function sameValues(actual: number[], expected: number[]): boolean {
  return (
    actual.length === expected.length &&
    actual.every((value: number, index: number): boolean =>
      nclose(value, expected[index]!, 0),
    )
  );
}
