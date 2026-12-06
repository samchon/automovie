import type { IAutoMovieClip } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleClip } from "./prepareSampleClip";

describe("prepareSampleClip", () => {
  const clip = (loop: IAutoMovieClip["loop"]): IAutoMovieClip => ({
    id: "clip",
    name: null,
    duration: 2,
    loop,
    tracks: [
      {
        channel: { kind: "node", node: "a", path: "translation" },
        interpolation: "linear",
        times: [0, 2],
        values: [0, 0, 0, 2, 4, 6],
      },
      {
        channel: { kind: "node", node: "b", path: "scale" },
        interpolation: "step",
        times: [0, 1, 2],
        values: [1, 1, 1, 2, 2, 2, 3, 3, 3],
      },
    ],
  });

  test("samples every track in order at a clamped clip time", () => {
    const sampled = prepareSampleClip(clip("none"));
    assert.deepEqual(sampled.keys, ["node:a:translation", "node:b:scale"]);
    const values = (t: number) => sampled.sample(t).map(({ value }) => value);
    assert.deepEqual(values(0.5), [[0.5, 1, 1.5], [1, 1, 1]]);
    // A step track changes at its exact key.
    assert.deepEqual(values(1), [[1, 2, 3], [2, 2, 2]]);
    assert.deepEqual(values(-1), [[0, 0, 0], [1, 1, 1]]);
    assert.deepEqual(sampled.sample(0.5)[1]!.channel, { kind: "node", node: "b", path: "scale" });
  });

  test("wraps a negative time of a repeating clip", () => {
    const sampled = prepareSampleClip(clip("repeat"));
    assert.deepEqual(sampled.sample(-1.5)[0]!.value, [0.5, 1, 1.5]);
  });

  test("throws at preparation on a duplicate channel key", () => {
    const doubled = clip("none");
    doubled.tracks.push({ ...doubled.tracks[0]! });
    assert.throws(() => prepareSampleClip(doubled));
  });
});
