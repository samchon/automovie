import type { IAutoMovieTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { clip } from "../../../../tooling/test-runner/src/support/engine/clip";
import { verifyFiniteClipSampling } from "../../../../tooling/test-runner/src/support/engine/verifyFiniteClipSampling";
import { AutoMovieEngineSequence as Sequence } from "../index";

describe("AutoMovieEngineSequence", () => {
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
