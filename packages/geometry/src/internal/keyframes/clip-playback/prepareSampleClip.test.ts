import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieClip } from "@automovie/interface";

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

  test("samples the independent cubic value, 45 degree slerp and opposite large endpoints, and owns its inputs", () => {
    const cubicClip: IAutoMovieClip = {
      id: "cubic", name: null, duration: 2, loop: "none",
      tracks: [{
        channel: { kind: "node", node: "a", path: "translation" },
        interpolation: "cubicspline",
        times: [0, 2],
        values: [
          9, 9, 9,
          1, 1, 1,
          0.5, 0.5, 0.5,
          -0.25, -0.25, -0.25,
          3, 3, 3,
          9, 9, 9,
        ],
      }],
    };
    const sampled = prepareSampleClip(cubicClip);
    assert.deepEqual(sampled.sample(0.5)[0]!.value, [1.4765625, 1.4765625, 1.4765625]);
    // Source edits after preparation do not change the prepared reader.
    cubicClip.tracks[0]!.times[1] = 4;
    cubicClip.tracks[0]!.values[4] = 99;
    assert.deepEqual(sampled.sample(0.5)[0]!.value, [1.4765625, 1.4765625, 1.4765625]);

    const rotationClip: IAutoMovieClip = {
      id: "rotation", name: null, duration: 1, loop: "none",
      tracks: [{
        channel: { kind: "node", node: "a", path: "rotation" },
        interpolation: "linear",
        times: [0, 1],
        values: [0, 0, 0, 1, Math.SQRT1_2, 0, 0, Math.SQRT1_2],
      }],
    };
    const turned = prepareSampleClip(rotationClip).sample(0.5)[0]!.value;
    assert.ok(Math.abs(turned[3]! - Math.cos(Math.PI / 8)) <= 1e-12, `${turned}`);
    assert.ok(Math.abs(turned[0]! - Math.sin(Math.PI / 8)) <= 1e-12, `${turned}`);

    const farClip: IAutoMovieClip = {
      id: "far", name: null, duration: 1, loop: "none",
      tracks: [{
        channel: { kind: "node", node: "a", path: "translation" },
        interpolation: "linear",
        times: [0, 1],
        values: [-Number.MAX_VALUE, 0, 0, Number.MAX_VALUE, 0, 0],
      }],
    };
    const far = prepareSampleClip(farClip).sample(0.5)[0]!.value;
    assert.equal(far[0], 0);
  });
});
