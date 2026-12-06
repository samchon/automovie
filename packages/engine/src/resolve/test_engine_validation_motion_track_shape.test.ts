import {
  AutoMovieEngineMotionValidation,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieConstraintViolation,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * The artifact gate and sampler share the track layout contract.
 *
 * Scenarios:
 *
 * 1. Dense scalar, vector, cubic, quaternion and morph tracks sample; incomplete
 *    track payloads fail at their field.
 * 2. Clip duration admission is stricter than sampling a zero-span key.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers shared clip layout admission, readable scalar, vector and quaternion forms and the zero-duration boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the artifact validator and sampler on literal tracks, checking the offending field and the sampled or refused result.
 * @evidence contracts/development/testing.md#independent-expectations Each track type has a known number of values per key, and cubic keys supply three such vectors. An incomplete payload cannot state the sample. A zero-time key can be read without creating an admitted duration.
 */
export function test_engine_validation_motion_track_shape(): void {
  const channel: IAutoMovieTrack["channel"] = {
    kind: "node",
    node: "n",
    path: "translation",
  };
  const base: IAutoMovieTrack = {
    channel,
    times: [0, 1],
    values: [0, 0, 0, 1, 1, 1],
    interpolation: "linear",
  };
  function clip(
    patch: Partial<IAutoMovieTrack> = {},
    envelope: Partial<IAutoMovieClip> = {},
  ): IAutoMovieClip {
    return {
      id: "clip",
      name: null,
      duration: 1,
      loop: "none",
      tracks: [{ ...base, ...patch }],
      ...envelope,
    };
  }
  function issues(value: IAutoMovieClip): IAutoMovieConstraintViolation[] {
    const errors: IAutoMovieConstraintViolation[] = [];
    AutoMovieEngineMotionValidation.validateClipArtifact(
      value,
      "$input.clip",
      errors,
    );
    return errors;
  }
  const cases: Array<[Partial<IAutoMovieTrack>, string]> = [
    [{ times: [] }, "times"],
    [{ values: [] }, "values"],
    [{ values: [1, 2] }, "values"],
    [{ interpolation: "cubicspline", values: [0, 1, 2, 3] }, "values"],
    [{ times: [-1, 1] }, "times[0]"],
    [{ times: [0, 2] }, "times[1]"],
    [{ times: [0, 0] }, "times[1]"],
  ];
  for (const [mutation, field] of cases) {
    const value: IAutoMovieClip = clip(mutation);
    TestValidator.predicate(
      "gate locates " + field,
      issues(value).some((i) => i.path === "$input.clip.tracks[0]." + field),
    );
    TestValidator.predicate(
      "sampler refuses " + field,
      throwsError(() => AutoMovieEngineSequence.prepareSampleClip(value)),
    );
  }
  for (const data of [
    clip(),
    clip({ times: [0], values: [1, 2, 3] }),
    clip({
      channel: { ...channel, path: "rotation" },
      values: [0, 0, 0, 1, 0, 0, 0, 1],
    }),
    clip({ channel: { ...channel, path: "weights" }, values: [0, 1, 1, 0] }),
    clip({}, { loop: "repeat" }),
  ])
    TestValidator.predicate(
      "valid payload is admitted and sampled",
      issues(data).length === 0 &&
        AutoMovieEngineSequence.prepareSampleClip(data).sample(0.5).length === 1,
    );
  const zero: IAutoMovieClip = clip(
    { times: [0], values: [0, 0, 0] },
    { duration: 0 },
  );
  TestValidator.predicate(
    "zero span is readable before artifact admission",
    issues(zero).some((i) => i.path === "$input.clip.duration") &&
      AutoMovieEngineSequence.prepareSampleClip(zero).sample(0.5).length === 1,
  );
}
