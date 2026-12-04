import type {
  IAutoMovieClip,
  IAutoMovieTrack,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineSequence as Sequence } from "../index";

describe("AutoMovieEngineSequence", () => {
  test("samples finite range crossings at negative loops and authored boundaries", () => {
    const extent = Number.MAX_VALUE;
    const track: IAutoMovieTrack = {
      channel: { kind: "node", node: "slider", path: "translation" },
      interpolation: "linear",
      times: [0, 1, 2],
      values: [-extent, extent, 0, extent, -extent, 4, extent, -extent, 4],
    };
    const held = Sequence.prepareSampleClip(clip("held", 2, "none", [track]));
    const loop = Sequence.prepareSampleClip(clip("loop", 2, "repeat", [track]));
    assert.deepEqual(held.sample(0.5)[0]!.value, [0, 0, 2]);
    assert.deepEqual(held.sample(1)[0]!.value, [extent, -extent, 4]);
    assert.deepEqual(loop.sample(-1.5)[0]!.value, [0, 0, 2]);
    assert.deepEqual(held.sample(-1.5)[0]!.value, [-extent, extent, 0]);
  });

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
});

function clip(
  id: string,
  duration: number,
  loop: IAutoMovieClip["loop"],
  tracks: IAutoMovieTrack[],
): IAutoMovieClip {
  return { id, name: null, duration, loop, tracks };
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
