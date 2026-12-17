import assert from "node:assert/strict";
import { nclose, qclose, throwsError } from "@automovie/config";
import { AutoMovieMotionLoop, IAutoMovieChannel, IAutoMovieClip, type IAutoMovieKeyframe, type IAutoMovieMotion, type IAutoMovieMotionKeyTolerance, type IAutoMoviePose, type IAutoMovieQuaternion, type IAutoMovieResolvedBone, type IAutoMovieSampledChannel, type IAutoMovieSkeleton, IAutoMovieTrack, type IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { clip } from "../internal/test/engine/clip";
import { importedNodeMotionTestSkeleton as skeleton } from "../internal/test/engine/importedNodeMotionTestSkeleton";
import { verifyFiniteClipSampling } from "../internal/test/engine/verifyFiniteClipSampling";
import { AutoMovieCoreHumanoidJointAxes } from "../kinematics/joint/AutoMovieCoreHumanoidJointAxes";
import { AutoMovieCoreKinematics } from "../kinematics/forward/AutoMovieCoreKinematics";
import { AutoMovieCoreMotionClip } from "../motion/schedule/AutoMovieCoreMotionClip";
import { AutoMovieCoreMotionSampling } from "../motion/interpolation/AutoMovieCoreMotionSampling";
import { AutoMovieCoreHumanoidRestFrame } from "../rom/AutoMovieCoreHumanoidRestFrame";
import { AutoMovieCoreSequence, AutoMovieCoreSequence as Sequence } from "./AutoMovieCoreSequence";

describe("AutoMovieCoreSequence", () => {
  test(
    "samples finite range crossings at negative loops and authored boundaries",
    verifyFiniteClipSampling,
  );

  test("selects the latest started track for each channel in raw shot time", () => {
    const rotation: IAutoMovieTrack = {
      channel: { kind: "node", node: "door", path: "rotation" },
      interpolation: "linear",
      times: [0.1],
      values: [0, 0, 0, 1],
    };
    const original = clip("original", 1, "none", [
      slide("door", [0.05, 0.4], [1, 2]),
      rotation,
    ]);
    const replacement = clip("replacement", 0.3, "repeat", [
      slide("door", [0.2, 0.25, 0.3], [10, 20, 30]),
    ]);
    const { keys, sample } = Sequence.prepareSampleClipSequence([
      original,
      replacement,
    ]);

    assert.deepEqual(keys, ["node:door:translation", "node:door:rotation"]);
    // The two long decimals are the representable seconds just before the keys.
    for (const [time, x, turn] of [
      [0.29999999999999993, 20, true],
      [0.3, 10, true],
      [0.4, 10, true],
      [-0.01, undefined, false],
      [0.049, undefined, false],
      [0.05, 1, false],
      [0.1, 1, true],
      [0.2, 10, true],
      [0.24999999999999997, 10, true],
      [0.25, 20, true],
    ] as const) {
      assert.deepEqual(
        sample(time).map((hit) => hit?.value),
        [x === undefined ? undefined : [x, 0, 0], turn ? [0, 0, 0, 1] : undefined],
        `shot second ${time}`,
      );
    }
  });

  test("keeps independent channels and distinguishes clocks with equal endpoints", () => {
    const times = [0, 1, 2, 3];
    const stepped = slide("step", times, [1, 2, 3, 4]);
    const linear = slide("linear", [...times], [0, 2, 4, 6], "linear");
    const shifted = slide("shifted", [0, 1.5, 2.5, 3], [10, 20, 30, 40]);
    const input = clip("shared", 3, "repeat", [stepped, linear, shifted]);
    const standalone = Sequence.prepareSampleClip(input);
    const sequence = Sequence.prepareSampleClipSequence([input]);

    times[1] = 1.25;
    linear.times[1] = 1.25;
    stepped.values[6] = 100;
    for (const { sample } of [standalone, sequence]) {
      const first = sample(1)[0]!;
      first.value[0] = 100;
      for (const [time, values] of [
        [2.25, [[3, 0, 0], [4.5, 0, 0], [20, 0, 0]]],
        [1, [[2, 0, 0], [2, 0, 0], [10, 0, 0]]],
        [3, [[1, 0, 0], [0, 0, 0], [10, 0, 0]]],
        [1.5, [[2, 0, 0], [3, 0, 0], [20, 0, 0]]],
        [2.5, [[3, 0, 0], [5, 0, 0], [30, 0, 0]]],
        [3.75, [[1, 0, 0], [1.5, 0, 0], [10, 0, 0]]],
      ] as const) {
        assert.deepEqual(sample(time).map((hit) => hit?.value), values);
      }
      assert.notStrictEqual(sample(1)[0]!.channel, first.channel);
    }
    assert.deepEqual(standalone.sample(-0.75).map((hit) => hit.value), [
      [3, 0, 0], [4.5, 0, 0], [20, 0, 0],
    ]);
    assert.deepEqual(sequence.sample(-0.75), [undefined, undefined, undefined]);
  });

  test("holds the opening value for a zero-duration repeating clip", () => {
    const input = clip("point", 0, "repeat", [
      slide("door", [0, 2], [7, 9], "linear"),
    ]);
    assert.deepEqual(Sequence.prepareSampleClip(input).sample(3)[0]!.value, [7, 0, 0]);
  });

  test("snapshots flat STEP values without slicing a separate source array for every key", () => {
    const count = 240;
    const times = Array.from({ length: count }, (_, key): number => key);
    const values = new CountedStepValues();
    for (let key = 0; key < count; ++key) values.push(key, -2 * key, key + 10);
    const track: IAutoMovieTrack = {
      channel: { kind: "node", node: "step", path: "translation" },
      interpolation: "step",
      times,
      values,
    };
    const read = Sequence.prepareSampleClip(clip("step", count, "repeat", [track]));
    const afterPreparation = values.slices;
    times[159] = 500;
    values[3 * 159] = 1e4;
    const first = read.sample(159)[0]!;
    first.value[0] = 1e5;
    for (const [time, key] of [
      [159.5, 159],
      [158.75, 158],
      [159, 159],
      [239.75, 239],
      [-80.25, 159],
      [240, 0],
      [159, 159],
    ] as const)
      assert.deepEqual(read.sample(time)[0]!.value, [key, -2 * key, key + 10]);
    assert.equal(values.slices, afterPreparation, "playback never slices the source again");
    assert.ok(
      afterPreparation <= 1,
      `one source snapshot suffices; saw ${afterPreparation} slices for ${count} keys`,
    );
  });

  test("keeps the preceding sampler's STEP decision when a segment fraction rounds to one", () => {
    const start = Number.EPSILON;
    const end = 3 + 2 * Number.EPSILON;
    const times: number[] = [start, end];
    const slice: typeof times.slice = times.slice.bind(times);
    let endReads: number = 0;
    times.slice = (first, last): number[] =>
      new Proxy(slice(first, last), {
        get(target, key, receiver) {
          if (key === "1") ++endReads;
          return Reflect.get(target, key, receiver);
        },
      });
    const read = Sequence.prepareSampleClip(
      clip("rounded-step", 4, "none", [slide("slider", times, [10, 20])]),
    );
    const preparedReads: number = endReads;
    times[1] = 4;
    // The two representable requests straddle the fraction's rounding point.
    assert.deepEqual(read.sample(3 - 2 * Number.EPSILON)[0]!.value, [10, 0, 0]);
    assert.deepEqual(read.sample(3)[0]!.value, [20, 0, 0]);
    assert.deepEqual(read.sample(end)[0]!.value, [20, 0, 0]);
    assert.equal(endReads, preparedReads, "two-key playback reuses the prepared end and span");
  });
});

class CountedStepValues extends Array<number> {
  public slices: number = 0;

  public static get [Symbol.species](): ArrayConstructor {
    return Array;
  }

  public override slice(start?: number, end?: number): number[] {
    ++this.slices;
    return super.slice(start, end);
  }
}

function slide(
  node: string,
  times: number[],
  x: number[],
  interpolation: IAutoMovieTrack["interpolation"] = "step",
): IAutoMovieTrack {
  return {
    channel: { kind: "node", node, path: "translation" },
    times,
    values: x.flatMap((value): number[] => [value, 0, 0]),
    interpolation,
  };
}

describe("AutoMovieCoreSequence.prepareSampleClip channels", (): void => {
  function NODE(
    path: "translation" | "rotation" | "scale" | "weights",
  ): IAutoMovieChannel {
    return { kind: "node", node: "n", path };
  }

  const PTR: IAutoMovieChannel = {
    kind: "pointer",
    pointer: "/x",
    valueType: "scalar",
  };

  function track(
    channel: IAutoMovieChannel,
    times: number[],
    values: number[],
    interpolation: IAutoMovieTrack["interpolation"],
  ): IAutoMovieTrack {
    return { channel, times, values, interpolation };
  }

  function clip(
    tracks: IAutoMovieTrack[],
    duration: number,
    loop: AutoMovieMotionLoop = "none",
  ): IAutoMovieClip {
    return { id: "c", name: null, duration, loop, tracks };
  }

  function val(
    clip: AutoMovieCoreSequence.ISampleClip,
    t: number,
    key: string,
  ): number[] {
    const hit: IAutoMovieSampledChannel | undefined =
      clip.sample(t)[clip.keys.indexOf(key)];
    if (hit === undefined) throw new Error(`${key} missing`);
    return hit.value;
  }

  function close(a: number[], b: number[], eps: number = 1e-6): boolean {
    return (
      a.length === b.length &&
      a.every((v: number, i: number): boolean => nclose(v, b[i]!, eps))
    );
  }

  /**
   * Sample existing linear, step and cubic tracks across scalar, vector,
   * quaternion and weights channels, including time normalization and
   * malformed-input refusals.
   *
   * Scenarios:
   *
   * 1. Linear translation from (0,0,0) to (10,20,30) reaches (5,10,15)
   *    at 0.5 s on the channel keyed as `node:n:translation`.
   * 2. Step interpolation holds the left key between knots, changes at an
   *    exact interior key, and clamps at the final key.
   * 3. Quaternion interpolation travels 45 degrees at half time and 22.5
   *    degrees at quarter time along a 90 degree turn about Y.
   * 4. A zero-tangent cubic spline from 0 to 10 gives 5 at 0.5 s and 1.5625
   *    at 0.25 s using the stored `[in, value, out]` triplets.
   * 5. Cubicspline on a rotation renormalizes the drifted result to a unit
   *    quaternion.
   * 6. Sampling before the first keyframe time (which is > 0) returns the first
   *    value; sampling at/after the last returns the last.
   * 7. A single-keyframe track returns that key at any time.
   * 8. A three-keyframe track samples the _interior_ segment (selecting [1,2], not
   *    [0,1]): the segment search advances past the first pair.
   * 9. A looping one-second clip wraps 1.25 s to 0.25 s and -0.25 s to 0.75 s.
   * 10. A non-looping one-second clip holds its final value at 5 s. A clip with
   *     zero duration reads at zero.
   * 11. Fixed-width channels reject tracks whose flattened value width does not match
   *     the channel's declared width, while `weights` remains variable-width.
   * 12. Negative clip duration and negative authored key times are refused.
   * 13. Tracks on positive-duration clips reject keyframes after the declared clip
   *     end.
   * 14. Duplicate track channel keys reject instead of silently overwriting the
   *     earlier sampled value.
   * 15. A linear segment between finite extremes on opposite sides of zero has a
   *     finite midpoint and returns its authored interior key exactly. Negative
   *     queries distinguish wrapping from holding the first key.
   */
  test("sample existing linear, step and cubic tracks across scalar, vector, quaternion and weights channels, including time normalization and malformed-input refusals", (): void => {
    verifyFiniteClipSampling();
    // 1. linear vec3
    const lin = AutoMovieCoreSequence.prepareSampleClip(
      clip(
        [track(NODE("translation"), [0, 1], [0, 0, 0, 10, 20, 30], "linear")],
        1,
      ),
    );
    assert.ok(close(val(lin, 0.5, "node:n:translation"), [5, 10, 15]), "linear vec3 midpoint");

    const multi = AutoMovieCoreSequence.prepareSampleClip(
      clip(
        [
          track(PTR, [0, 1], [0, 1], "linear"),
          track(NODE("scale"), [0, 1], [1, 1, 1, 2, 2, 2], "linear"),
        ],
        1,
      ),
    );
    const simultaneous: IAutoMovieSampledChannel[] = multi.sample(0.5);
    assert.deepEqual(namedFacts([
        [
          "closeMultiGet",
          (): boolean =>
            close(simultaneous[multi.keys.indexOf("ptr:/x")]?.value ?? [], [0.5]),
        ],
        [
          "closeMultiGet2",
          (): boolean =>
            close(
              simultaneous[multi.keys.indexOf("node:n:scale")]?.value ?? [],
              [1.5, 1.5, 1.5],
            ),
        ],
      ]), { closeMultiGet: true, closeMultiGet2: true }, "distinct channels sample together");

    // 2. step holds left
    const stepClip = AutoMovieCoreSequence.prepareSampleClip(
      clip(
        [track(NODE("translation"), [0, 1], [0, 0, 0, 10, 20, 30], "step")],
        1,
      ),
    );
    assert.ok(close(val(stepClip, 0.5, "node:n:translation"), [0, 0, 0]), "step holds left keyframe");

    // an EXACT hit on an interior key takes that key's value: glTF STEP is
    // v_k for t_k <= t < t_(k+1), and the fixed sampling clock makes exact
    // frame-aligned hits the norm, so holding the PREVIOUS key here played
    // every step change one sample late (#1054)
    const stepThree = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0, 1, 2], [10, 20, 30], "step")], 2),
    );
    assert.deepEqual(namedFacts([
        [
          "closeValStepThree",
          (): boolean => close(val(stepThree, 1, "ptr:/x"), [20]),
        ],
        [
          "closeValStepThree2",
          (): boolean => close(val(stepThree, 1 - 1e-9, "ptr:/x"), [10]),
        ],
        [
          "closeValStepThree3",
          (): boolean => close(val(stepThree, 1.999, "ptr:/x"), [20]),
        ],
        [
          "closeValStepThree4",
          (): boolean => close(val(stepThree, 2, "ptr:/x"), [30]),
        ],
      ]), {
        closeValStepThree: true,
        closeValStepThree2: true,
        closeValStepThree3: true,
        closeValStepThree4: true,
      }, "step exact interior hit takes the hit key, asymptotes stay held");

    const weights = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(NODE("weights"), [0, 1], [0, 0, 1, 1], "linear")], 1),
    );
    assert.ok(close(val(weights, 0.5, "node:n:weights"), [0.5, 0.5]), "weights channel accepts variable width");

    // 3. linear rotation slerps
    const s: number = Math.SQRT1_2;
    const rot = AutoMovieCoreSequence.prepareSampleClip(
      clip(
        [track(NODE("rotation"), [0, 1], [0, 0, 0, 1, 0, s, 0, s], "linear")],
        1,
      ),
    );
    const half: number[] = val(rot, 0.5, "node:n:rotation");
    const quarter: number[] = val(rot, 0.25, "node:n:rotation");
    const c225: number = Math.cos(Math.PI / 8);
    const s225: number = Math.sin(Math.PI / 8);
    assert.ok(qclose(
        { x: half[0]!, y: half[1]!, z: half[2]!, w: half[3]! },
        { x: 0, y: s225, z: 0, w: c225 },
      ) && close(quarter, [0, Math.sin(Math.PI / 16), 0, Math.cos(Math.PI / 16)]), "linear rotation slerps at the midpoint and quarter point");

    // 4. cubicspline scalar, zero tangents → Hermite blend
    const cubic = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0, 1], [0, 0, 0, 0, 10, 0], "cubicspline")], 1),
    );
    assert.ok(close(val(cubic, 0.5, "ptr:/x"), [5]) &&
        close(val(cubic, 0.25, "ptr:/x"), [1.5625]), "cubicspline zero-tangent midpoint and quarter point");
    // sampling a cubicspline track at/after its end reads the keyframe value
    // through the [in, value, out] triplet offset (not the interior Hermite path)
    assert.ok(close(val(cubic, 1, "ptr:/x"), [10]), "cubicspline end reads the value past the in-tangent");

    // 5. cubicspline rotation renormalizes
    const cubicRot = AutoMovieCoreSequence.prepareSampleClip(
      clip(
        [
          track(
            NODE("rotation"),
            [0, 1],
            [
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              1,
              0,
              0,
              0,
              0,
              0,
              0,
              0,
              s,
              0,
              s,
              0,
              0,
              0,
              0,
              0,
              0,
            ],
            "cubicspline",
          ),
        ],
        1,
      ),
    );
    const cr: number[] = val(cubicRot, 0.5, "node:n:rotation");
    assert.ok(nclose(Math.hypot(cr[0]!, cr[1]!, cr[2]!, cr[3]!), 1), "cubicspline rotation stays unit length");

    // 6. before first (first key time > 0) and at/after last
    const offset = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0.5, 1], [3, 9], "linear")], 1),
    );
    assert.ok(close(val(offset, 0.2, "ptr:/x"), [3]), "before first keyframe returns first value");
    assert.ok(close(val(offset, 1, "ptr:/x"), [9]), "at last keyframe returns last value");

    // 7. single keyframe
    const single = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0.5], [7], "linear")], 1),
    );
    assert.ok(close(val(single, 0.5, "ptr:/x"), [7]), "single keyframe returns its value");

    // 8. interior segment of three keyframes
    const three = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0, 1, 2], [0, 10, 30], "linear")], 2),
    );
    assert.ok(close(val(three, 1.5, "ptr:/x"), [20]), "three-keyframe interior segment");

    // 9. looping wrap (positive and negative)
    const loop = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0, 1], [0, 10], "linear")], 1, "repeat"),
    );
    assert.ok(close(val(loop, 1.25, "ptr:/x"), [2.5]), "loop wraps t=1.25 to 0.25");
    assert.ok(close(val(loop, -0.25, "ptr:/x"), [7.5]), "loop wraps -0.25 s to 0.75 s");

    // 10. clamp past end, and zero-duration
    assert.ok(close(val(lin, 5, "node:n:translation"), [10, 20, 30]), "non-loop clamps past end to last value");
    const zero = AutoMovieCoreSequence.prepareSampleClip(
      clip([track(PTR, [0, 1], [4, 8], "linear")], 0),
    );
    assert.ok(close(val(zero, 5, "ptr:/x"), [4]), "zero-duration normalizes to start");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [], [], "linear")], 1),
          ),
        'track "ptr:/x" must have keyframes to sample',
      ), "empty track keyframes reject sampling");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(clip([], -1)),
        ["clip duration", "non-negative", "-1"],
      ), "negative clip duration rejects");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [-0.5, 0.5], [0, 1], "linear")], 1),
          ),
        ['track "ptr:/x"', "keyframe times", "non-negative", "-0.5"],
      ), "track keyframe times reject negative start");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [0, 2], [0, 1], "linear")], 1),
          ),
        ['track "ptr:/x"', "clip duration", "1", "2"],
      ), "track keyframe times reject past clip duration");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip(
              [
                track(PTR, [0, 1], [0, 1], "linear"),
                track(PTR, [0, 1], [1, 2], "linear"),
              ],
              1,
            ),
          ),
        ["duplicate track channel", "ptr:/x"],
      ), "duplicate track channels reject sampling");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [0, 0], [0, 1], "linear")], 1),
          ),
        ['track "ptr:/x"', "strictly increasing"],
      ), "track keyframe times reject duplicates");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [0], [], "linear")], 1),
          ),
        ['track "ptr:/x"', "values", "must not be empty"],
      ), "track values reject empty payload");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [0, 1], [0, 1, 2], "linear")], 1),
          ),
        ['track "ptr:/x"', "values length", "divide evenly"],
      ), "track values reject uneven keyframe stride");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [0], [0, 1], "cubicspline")], 1),
          ),
        ['track "ptr:/x"', "cubicspline", "divisible by 3"],
      ), "cubicspline values reject non-triplet stride");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip([track(PTR, [0, 1], [0, 0, 1, 1], "linear")], 1),
          ),
        ['track "ptr:/x"', "value width", "1", "2"],
      ), "scalar channel rejects vec2-width values");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip(
            clip(
              [track(NODE("rotation"), [0, 1], [0, 0, 1, 0, 0, 1], "linear")],
              1,
            ),
          ),
        ['track "node:n:rotation"', "value width", "4", "3"],
      ), "rotation channel rejects vec3-width values");
  });
});

describe("AutoMovieCoreSequence.prepareSampleClip key search", (): void => {
  const DT: number = 0.1;

  const N: number = 240;

  const TRANSLATION: IAutoMovieChannel = {
    kind: "node",
    node: "n",
    path: "translation",
  };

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
   */
  test("check keyframe selection on a prepared 240-key translation ramp", (): void => {
    const clip: IAutoMovieClip = rampClip();
    const { keys, sample }: AutoMovieCoreSequence.ISampleClip =
      AutoMovieCoreSequence.prepareSampleClip(clip);
    const place: number = keys.indexOf(KEY);
    assert.deepEqual(keys, ["node:n:scale", KEY], "track keys in clip order");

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
      assert.deepEqual(namedFacts([
          ["x", (): boolean => nclose(v[0]!, t / DT, 1e-9)],
          ["y", (): boolean => nclose(v[1]!, 0, 0)],
          ["z", (): boolean => nclose(v[2]!, 0, 0)],
        ]), { x: true, y: true, z: true }, `translation ramp at t=${t.toFixed(4)}`);
    }

    const key137: IAutoMovieSampledChannel = translationAt(137 * DT);
    assert.deepEqual(key137.channel, {
      kind: "node",
      node: "n",
      path: "translation",
    }, "sampled translation channel");
    assert.ok(sameValues(key137.value, [137, 0, 0]), "exact key 137 returns x=137");
    assert.ok(sameValues(translationAt(200 * DT).value, [200, 0, 0]), "exact key 200 returns x=200");

    assert.ok(throwsError(
        (): AutoMovieCoreSequence.ISampleClip =>
          AutoMovieCoreSequence.prepareSampleClip({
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
      ), "equal adjacent translation key times are refused at preparation");
  });
});

describe("AutoMovieCoreSequence imported node clips", (): void => {
  /** The hips' rest offset in the fixture rig. */
  const HIPS_REST: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  /** Rounding of the test's own angle and distance arithmetic. */
  const ROUNDING: number = 1e-9;

  const SKELETON: IAutoMovieSkeleton = skeleton();

  /** A cubic-spline track: per key, in-tangent, value and out-tangent. */
  function cubic(
    node: string,
    path: "rotation" | "translation",
    times: number[],
    values: number[],
  ): IAutoMovieTrack {
    return {
      channel: { kind: "node", node, path },
      times,
      values,
      interpolation: "cubicspline",
    };
  }

  /**
   * A one-second take with tangents: the spine swings out and back about two
   * axes, and the pelvis travels 2 m along X while bulging along Z.
   */
  function curved(): IAutoMovieClip {
    const half: number = Math.SQRT1_2;
    return {
      id: "cubic-take",
      name: null,
      duration: 1,
      loop: "none",
      tracks: [
        cubic(
          "pelvis-node",
          "translation",
          [0, 1],
          [0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, -2, 2, 1, 0, 0, 0, 0],
        ),
        cubic(
          "pelvis-node",
          "rotation",
          [0, 1],
          [
            0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
            0,
          ],
        ),
        cubic(
          "spine-node",
          "rotation",
          [0, 0.5, 1],
          [
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            1,
            2,
            1,
            0,
            0,
            1,
            0,
            0,
            0,
            half,
            0,
            0,
            half,
            -1,
            0,
            0.5,
            0,
            -2,
            -1,
            0,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
          ],
        ),
      ],
    };
  }

  /** The same take held still: constant values and zero tangents. */
  function held(): IAutoMovieClip {
    const still: number[] = [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0];
    return {
      ...curved(),
      tracks: [
        cubic("pelvis-node", "rotation", [0, 1], [...still, ...still]),
        cubic(
          "spine-node",
          "rotation",
          [0, 0.5, 1],
          [...still, ...still, ...still],
        ),
      ],
    };
  }

  /** Lower a cubic take with an optional bound. */
  function lower(
    clip: IAutoMovieClip,
    tolerance?: IAutoMovieMotionKeyTolerance,
  ): IAutoMovieMotion {
    return AutoMovieCoreMotionClip.importedNodeClipToAutoMovieMotion({
      clip,
      sourceSkeleton: SKELETON,
      mapping: [
        { node: "spine-node", bone: "spine" },
        { node: "pelvis-node", bone: "hips" },
      ],
      motionId: "cubic-clinical",
      ...(tolerance === undefined ? {} : { tolerance }),
    });
  }

  /**
   * The default 120 Hz reference grid over the keys 0, 0.5 and 1, built as the
   * grid is: each key interval from its start at whole steps of 1/120 s.
   */
  const GRID: number[] = [
    ...Array.from({ length: 61 }, (_: unknown, i: number): number => i / 120),
    ...Array.from(
      { length: 59 },
      (_: unknown, i: number): number => 0.5 + (i + 1) / 120,
    ),
    1,
  ];

  /** The shortest angle between two rotations, degrees, accurate near zero. */
  function degrees(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
    // a * conjugate(b): its vector part's length and its scalar give the half
    // angle without the cancellation an arccosine of the dot product has.
    const w: number = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z;
    const x: number = -a.w * b.x + a.x * b.w - a.y * b.z + a.z * b.y;
    const y: number = -a.w * b.y + a.y * b.w - a.z * b.x + a.x * b.z;
    const z: number = -a.w * b.z + a.z * b.w - a.x * b.y + a.y * b.x;
    return (2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) * 180) / Math.PI;
  }

  /**
   * Whether the lowered motion stays within a bound of its source at every
   * reference sample: the spine's local rotation, rest times articulation,
   * against the sampled glTF value, and the hips translation against its
   * source less the rest offset.
   */
  function within(
    source: AutoMovieCoreSequence.ISampleClip,
    motion: IAutoMovieMotion,
    resolvePose: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[],
    tolerance: IAutoMovieMotionKeyTolerance,
  ): boolean {
    const samplePose = AutoMovieCoreMotionSampling.prepareSamplePose(motion);
    const spineIndex: number = source.keys.indexOf("node:spine-node:rotation");
    const hipsIndex: number = source.keys.indexOf("node:pelvis-node:translation");
    return GRID.every((time: number): boolean => {
      const pose: IAutoMoviePose = samplePose(time);
      const spine: IAutoMovieResolvedBone = resolvePose(pose)[0]!;
      const sampled = source.sample(time);
      const [x, y, z, w] = sampled[spineIndex]!.value;
      const rotated: boolean =
        degrees(spine.localRotation, { x: x!, y: y!, z: z!, w: w! }) <=
        tolerance.rotation + ROUNDING;
      if (pose.root === null) return false;
      const travel: number[] = sampled[hipsIndex]!.value;
      const at: IAutoMovieVector3 = pose.root.translation;
      return (
        rotated &&
        Math.hypot(
          at.x - (travel[0]! - HIPS_REST.x),
          at.y - (travel[1]! - HIPS_REST.y),
          at.z - (travel[2]! - HIPS_REST.z),
        ) <=
          tolerance.translation + ROUNDING
      );
    });
  }

  /** The keyframe times of a lowered motion. */
  function times(motion: IAutoMovieMotion): number[] {
    return motion.keyframes.map(
      (frame: IAutoMovieKeyframe): number => frame.time,
    );
  }

  /** Whether a lowered motion keeps every source key time. */
  function keys(motion: IAutoMovieMotion): boolean {
    return [0, 0.5, 1].every((key: number): boolean =>
      times(motion).includes(key),
    );
  }

  /**
   * Imported cubic-spline node tracks lower to linearly eased clinical keyframes
   * that keep every source key and add only the keys a stated bound needs against
   * the glTF cubic Hermite source.
   *
   * Scenarios:
   *
   * 1. A curved take under a 0.5 degree and 1 mm bound keeps the keys 0, 0.5 and 1,
   *    adds keyframes between them, eases every keyframe linearly and stays
   *    within the bound at every reference sample.
   * 2. A looser 5 degree and 1 cm bound stays within itself with fewer keyframes,
   *    still keeping the source keys.
   * 3. The default bound, the engine's joint resolution and 0.1 mm, holds at every
   *    reference sample.
   * 4. A held take with zero tangents needs no keyframe beyond its source keys.
   */
  test("imported cubic-spline node tracks lower to linearly eased clinical keyframes that keep every source key and add only the keys a stated bound needs against the glTF cubic Hermite source", (): void => {
    const tight: IAutoMovieMotionKeyTolerance = {
      rotation: 0.5,
      translation: 1e-3,
    };
    const loose: IAutoMovieMotionKeyTolerance = {
      rotation: 5,
      translation: 1e-2,
    };
    const clip: IAutoMovieClip = curved();
    const source = AutoMovieCoreSequence.prepareSampleClip(clip);
    const resolvePose = AutoMovieCoreKinematics.prepareResolvePose(
      SKELETON,
      AutoMovieCoreHumanoidJointAxes,
      AutoMovieCoreHumanoidRestFrame,
      undefined,
      ["spine"],
    );
    const fine: IAutoMovieMotion = lower(clip, tight);
    const coarse: IAutoMovieMotion = lower(clip, loose);
    assert.ok(keys(fine) &&
        fine.keyframes.length > 3 &&
        fine.keyframes.every(
          (frame: IAutoMovieKeyframe): boolean => frame.easing === "linear",
        ) &&
        within(source, fine, resolvePose, tight), "a curved take keeps its keys, adds knots and stays within its bound");
    assert.ok(keys(coarse) &&
        coarse.keyframes.length < fine.keyframes.length &&
        within(source, coarse, resolvePose, loose), "a looser bound keeps fewer keyframes and still holds");
    assert.ok(within(source, lower(clip), resolvePose, {
        rotation: 0.01,
        translation: 1e-4,
      }), "the default bound holds at every reference sample");
    assert.deepEqual(times(lower(held(), tight)), [0, 0.5, 1], "a held take needs only its source keys");
  });

  /**
   * An imported linear take follows the slerp between its keys.
   *
   * Scenarios:
   *
   * 1. The spine turns 90 degrees about an axis halfway between flexion and
   *    abduction. Its source keys alone break the default bound, and the lowered
   *    motion holds it at every reference sample.
   * 2. A turn about one clinical axis eases linearly by itself and gains no
   *    keyframe.
   */
  test("imported linear node tracks follow the slerp between their keys", (): void => {
    function linear(turned: readonly number[]): IAutoMovieClip {
      const tracks: [string, "rotation" | "translation", number[], number[]][] = [
        ["pelvis-node", "translation", [0, 1], [0, 1, 0, 2, 1, 0]],
        ["pelvis-node", "rotation", [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]],
        ["spine-node", "rotation", [0, 0.5, 1], [0, 0, 0, 1, ...turned, 0, 0, 0, 1]],
      ];
      return {
        ...curved(),
        tracks: tracks.map(
          ([node, path, at, values]): IAutoMovieTrack => ({
            ...cubic(node, path, at, values),
            interpolation: "linear",
          }),
        ),
      };
    }
    const bound: IAutoMovieMotionKeyTolerance = {
      rotation: 0.01,
      translation: 1e-4,
    };
    const resolvePose = AutoMovieCoreKinematics.prepareResolvePose(
      SKELETON,
      AutoMovieCoreHumanoidJointAxes,
      AutoMovieCoreHumanoidRestFrame,
      undefined,
      ["spine"],
    );
    const clip: IAutoMovieClip = linear([0.5, 0, 0.5, Math.SQRT1_2]);
    const source = AutoMovieCoreSequence.prepareSampleClip(clip);
    const motion: IAutoMovieMotion = lower(clip);
    assert.ok(keys(motion) && within(source, motion, resolvePose, bound));
    const keyed: IAutoMovieMotion = {
      ...motion,
      keyframes: motion.keyframes.filter(({ time }): boolean =>
        [0, 0.5, 1].includes(time),
      ),
    };
    assert.ok(!within(source, keyed, resolvePose, bound));
    assert.deepEqual(
      times(lower(linear([Math.SQRT1_2, 0, 0, Math.SQRT1_2]))),
      [0, 0.5, 1],
    );
  });
});
