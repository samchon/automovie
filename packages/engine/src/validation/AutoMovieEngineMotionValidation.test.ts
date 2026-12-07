import assert from "node:assert/strict";
import { throwsError } from "@automovie/config";
import type { AutoMovieInterpolation, IAutoMovieChannel, IAutoMovieClip, IAutoMovieConstraintViolation, IAutoMovieNodeChannel, IAutoMovieTrack } from "@automovie/interface";
import { describe, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineMotionValidation } from "./AutoMovieEngineMotionValidation";

describe("AutoMovieEngineMotionValidation.validateClipArtifact strides", (): void => {
  /** A clip carrying one track, whose payload the caller states. */
  function clip(
    channel: IAutoMovieChannel,
    times: number[],
    values: number[],
    interpolation: AutoMovieInterpolation = "linear",
  ): IAutoMovieClip {
    return {
      id: "c",
      name: null,
      duration: 100,
      loop: "none",
      tracks: [{ channel, times, values, interpolation }],
    };
  }

  function NODE(path: IAutoMovieNodeChannel["path"]): IAutoMovieChannel {
    return {
      kind: "node",
      node: "n",
      path,
    };
  }

  function faultOn(value: IAutoMovieClip): IAutoMovieConstraintViolation {
    const violations: IAutoMovieConstraintViolation[] = [];
    AutoMovieEngineMotionValidation.validateClipArtifact(
      value,
      "$input.clip",
      violations,
    );
    const found: IAutoMovieConstraintViolation | undefined = violations.find(
      (item: IAutoMovieConstraintViolation): boolean =>
        item.path === "$input.clip.tracks[0].values",
    );
    if (found === undefined)
      throw new Error("the payload under test must be refused at `values`");
    return found;
  }

  /** Every fragment appears in the gate's message. */
  function says(value: IAutoMovieClip, fragments: string[]): boolean {
    const { expected }: IAutoMovieConstraintViolation = faultOn(value);
    return fragments.every((fragment: string): boolean =>
      expected.includes(fragment),
    );
  }

  /** The S-05 trajectory that could not converge: 67 keyframes, 195 values. */
  const S05_TIMES: number[] = Array.from(
    { length: 67 },
    (_: unknown, i: number): number => i,
  );

  const S05_VALUES: number[] = Array.from({ length: 195 }, (): number => 0);

  /**
   * The clip-shape faults state the arithmetic that would satisfy them.
   *
   * `clipTrackShape` named its numbers in every check but one. The stride check
   * said "values length must divide evenly by keyframe count" and stopped: no
   * keyframe count, no values length, no per-keyframe width, and a `return` that
   * put the sibling check which DOES name the width out of reach, so the author
   * most lost was told least (#1362). A benchmark agent hand-authoring a 67-frame
   * trajectory failed four consecutive `commitShot` calls against that message
   * and finally collapsed its curve to two keyframes, which is not the motion it
   * was authoring.
   *
   * The width now rides the stride fault itself rather than the check below it,
   * because the width arithmetic below is meaningless on a fractional stride: it
   * would report a computed width that is not a real one. The three faults that
   * judge a dense payload also stop echoing the whole `values` array back as the
   * violation's `value`, which spent hundreds of floats of the client's context
   * saying nothing the message did not.
   *
   * Numbers below are hand arithmetic on the stated payload, never read back from
   * the validator.
   *
   * Scenarios:
   *
   * 1. The reproduction: 195 values over 67 keyframe times on a `translation` track
   *    names 67, 195, the 3 values per keyframe, and the 201 that satisfies it,
   *    and reports the LENGTH as the violation's value rather than 195 floats.
   * 2. The sampler speaks the same arithmetic, since both sides read one contract:
   *    the throw for that payload carries the same four numbers.
   * 3. The negative twin for the width clause: a `weights` channel fixes no width (a
   *    morph vector is as wide as the model), so the fault states the counts and
   *    claims no per-keyframe number it cannot know.
   * 4. `cubicspline` triples the per-keyframe cost, so the same channel demands 9
   *    per keyframe and the fault says so.
   * 5. The non-triplet `cubicspline` stride states the division it failed.
   * 6. The width fault, reachable only on a WHOLE stride, states the total the
   *    payload must hold beside the width it got.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers clip width and stride diagnostics, including the sampler's matching refusal and an unfixed morph dimension.
   * @evidence contracts/development/testing.md#behavioral-verification Calls validateClipArtifact and prepareSampleClip with explicit channel payloads. It reads the diagnostic arithmetic and the recorded payload length.
   * @evidence contracts/development/testing.md#independent-expectations Sixty-seven translation keys require 201 values at width three or 603 at cubic width nine. A morph width depends on its target, so the stated input counts alone cannot imply a per-key width.
   */
  test("the clip-shape faults state the arithmetic that would satisfy them", (): void => {
    // 1. the reproduction, with every number the author needed.
    const uneven: IAutoMovieClip = clip(
      NODE("translation"),
      S05_TIMES,
      S05_VALUES,
    );
    assert.ok(says(uneven, [
        "keyframe count 67",
        "195 does not",
        "carries 3 per keyframe",
        "values must hold 201",
      ]), "the stride fault names the counts, the width, and the target length");
    assert.deepEqual(faultOn(uneven).value, 195, "the violation carries the length, not the 195 floats");

    // 2. one contract, two voices: the sampler throws the same arithmetic.
    assert.ok(throwsError(
        (): AutoMovieEngineSequence.ISampleClip =>
          AutoMovieEngineSequence.prepareSampleClip(uneven),
        ["keyframe count 67", "195 does not", "values must hold 201"],
      ), "the sampler's throw carries the same numbers");

    // 3. a channel that fixes no width claims none.
    const weights: IAutoMovieClip = clip(NODE("weights"), [0, 1], [0, 0, 1]);
    const weightsFault: IAutoMovieConstraintViolation = faultOn(weights);
    assert.deepEqual(namedFacts([
        [
          "weightsFaultExpectedIncludes",
          (): boolean => weightsFault.expected.includes("keyframe count 2"),
        ],
        [
          "weightsFaultExpectedIncludes2",
          (): boolean => weightsFault.expected.includes("3 does not"),
        ],
        [
          "weightsFaultExpectedIncludes3",
          (): boolean => !weightsFault.expected.includes("per keyframe"),
        ],
      ]), {
        weightsFaultExpectedIncludes: true,
        weightsFaultExpectedIncludes2: true,
        weightsFaultExpectedIncludes3: true,
      }, "a weights track states the counts and no invented width");

    // 4. cubicspline stores in-tangent / value / out-tangent per keyframe.
    assert.ok(says(clip(NODE("translation"), S05_TIMES, S05_VALUES, "cubicspline"), [
        "carries 9 per keyframe",
        "values must hold 603",
      ]), "a cubicspline track states the tripled per-keyframe cost");

    // 5. the non-triplet cubicspline stride states its division.
    assert.ok(says(clip(NODE("translation"), [0], [0, 1], "cubicspline"), [
        "divisible by 3",
        "2 values / 1 times gives 2",
      ]), "a whole but non-triplet cubicspline stride names the stride");

    // 6. the width fault, past a whole stride, states the total as well.
    assert.ok(says(clip(NODE("translation"), [0, 1], [0, 0, 1, 1]), [
        "value width must be 3, but was 2",
        "4 values / 2 times must be 6",
      ]), "the width fault names the total the payload must hold");
  });
});

describe("AutoMovieEngineMotionValidation.validateClipArtifact track shapes", (): void => {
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
  test("the artifact gate and sampler share the track layout contract", (): void => {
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
      assert.ok(issues(value).some((i) => i.path === "$input.clip.tracks[0]." + field), "gate locates " + field);
      assert.ok(throwsError(() => AutoMovieEngineSequence.prepareSampleClip(value)), "sampler refuses " + field);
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
      assert.ok(issues(data).length === 0 &&
          AutoMovieEngineSequence.prepareSampleClip(data).sample(0.5).length === 1, "valid payload is admitted and sampled");
    const zero: IAutoMovieClip = clip(
      { times: [0], values: [0, 0, 0] },
      { duration: 0 },
    );
    assert.ok(issues(zero).some((i) => i.path === "$input.clip.duration") &&
        AutoMovieEngineSequence.prepareSampleClip(zero).sample(0.5).length === 1, "zero span is readable before artifact admission");
  });
});
