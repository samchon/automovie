import type { IAutoMovieClip } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { watchHost } from "../test/watchHost";
import { clipChainRatio } from "./clipChainRatio";
import { settleClipLinks } from "./settleClipLinks";
import { settleClipTracks } from "./settleClipTracks";

test.each([16, 32])("a recording settles %i ordered keys without sorting or copying damaged rows", (count) => {
  const work = [];
  for (const torn of [false, true]) {
    const times = Array.from({ length: count }, (_, i) => i);
    const raw = times.flatMap((i) => [0, 0, 0, i === 0 ? 2 : 1]);
    if (torn) raw.pop();
    let slices = 0;
    let tail = 0;
    const values = new Proxy(raw, {
      get(target, key, receiver) {
        if (key === "slice") ++slices;
        if (torn && typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= 4 * (count - 1)) ++tail;
        return Reflect.get(target, key, receiver);
      },
    });
    const faults: unknown[] = [];
    const checked = watchHost(Array.prototype, "sort", () => settleClipTracks({
      id: "turn", name: null, loop: "none", duration: count,
      tracks: [{ channel: { kind: "node", node: "arm", path: "rotation" }, times, values, interpolation: "linear" }],
    }, ({ kind, value }, severity = "error") => { faults.push([severity, kind, value]); }));
    assert.deepEqual(faults, [...(torn ? [["error", "range", 4 * count - 1]] : []), ["warning", "range", 0]]);
    const kept = times.slice(0, count - Number(torn));
    assert.deepEqual(checked.value.tracks[0]!.times, kept);
    assert.deepEqual(checked.value.tracks[0]!.values, kept.flatMap(() => [0, 0, 0, 1]));
    assert.equal(raw[3], 2);
    assert.notEqual(checked.value.tracks[0]!.times, times);
    work.push([checked.calls.length, slices, tail]);
  }
  assert.deepEqual(work, [[0, 0, 0], [0, 0, 0]]);
});

test("a recording keeps the first complete key at a second and names the damaged rows", () => {
  const clip: IAutoMovieClip = {
    id: "turn", name: null, loop: "none", duration: -1,
    tracks: [{
      channel: { kind: "node", node: "hinge", path: "rotation" }, interpolation: "linear",
      times: [2, 0, 2, 1, 1.5, 1.75],
      values: [
        0, 0, 2, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0,
        Number.MAX_VALUE, Number.MAX_VALUE, 0, 0, 0,
      ],
    }],
  };
  const faults: unknown[] = [];
  const result = settleClipTracks(clip, ({ kind, segments, value }, severity = "error") => {
    faults.push([severity, kind, segments, value]);
  });
  assert.equal(result.duration, 2);
  assert.deepEqual(result.tracks, [{
    ...clip.tracks[0], times: [0, 2], values: [0, 0, 0, 1, 0, 0, 1, 0],
  }]);
  const values = ["clip", "tracks", 0, "values"];
  const times = ["clip", "tracks", 0, "times"];
  assert.deepEqual(faults, [
    ["error", "range", ["clip", "duration"], -1],
    ["error", "range", values, 21],
    ["error", "range", values, 3],
    ["warning", "range", values, 0],
    ["warning", "range", times, null],
    ["error", "duplicate", times, 2],
  ]);
});

test("a mirrored link keeps its scale and reports a collapsed axis and an overflowing turn", () => {
  const faults: unknown[] = [];
  const [link] = settleClipLinks([{
    id: "hinge", parent: null,
    rest: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0, w: 0 },
      scale: { x: -2, y: 0, z: 0.5 },
    },
  }], ({ segments }) => { faults.push(segments); });
  assert.deepEqual(faults, [["links", 0, "rest", "rotation"], ["links", 0, "rest", "scale", "y"]]);
  assert.deepEqual(link!.rest.scale, { x: -2, y: 1, z: 0.5 });
  assert.deepEqual(link!.rest.rotation, { x: 0, y: 0, z: 0, w: 1 });
});

test("a chain needs positive lengths and a representable change of scale", () => {
  assert.equal(clipChainRatio(2, 0.5), 4);
  assert.equal(clipChainRatio(0, 0), "has no length in the rig");
  assert.equal(clipChainRatio(0, 1), "has no length in the rig");
  assert.equal(clipChainRatio(1, 0), "has no length in the recording");
  for (const [rig, source] of [[1, Number.MIN_VALUE], [Number.MIN_VALUE, 4]] as const)
    assert.equal(clipChainRatio(rig, source), "needs a scale outside the positive range of binary64");
});
