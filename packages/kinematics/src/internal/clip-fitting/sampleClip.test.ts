import assert from "node:assert/strict";
import { test } from "vitest";

import type { IClipFrame } from "./IClipFrame";
import type { IClipNumber } from "./IClipNumber";
import { sampleClip } from "./sampleClip";

test.each(["linear", "cubicspline"] as const)("a %s channel asks for each sample once, including a turn on either side of the middle", (interpolation) => {
  const cubic = interpolation === "cubicspline";
  const number: IClipNumber = {
    track: {
      channel: { kind: "node", node: "light", path: "weights" }, interpolation,
      times: [0, 1], values: cubic ? [1, 0, 1, 1, 0, 1] : [0, 0],
    },
    width: 1, component: 0, error: 0.001,
  };
  const reads: number[] = [];
  const empty = new Float64Array();
  const read = (time: number, jumps: boolean): IClipFrame => {
    reads.push(time);
    const value = cubic ? time * (1 - time) * (1 - 2 * time) : 0;
    return { time, jumps, numbers: Float64Array.of(value), places: empty, turns: empty, mirrors: empty };
  };
  const frames = sampleClip(read, [], [number], [{ time: 0, jumps: false }, { time: 1, jumps: false }], {
    distance: 0.002, angle: 0.2, time: 0.001,
  });
  if (!cubic) {
    assert.deepEqual(reads, [0, 1, 0.5]);
    assert.equal(frames.length, 2);
  } else {
    assert.equal(frames.find(({ time }) => time === 0.25)?.numbers[0], 0.09375);
    assert.equal(frames.find(({ time }) => time === 0.75)?.numbers[0], -0.09375);
    assert.equal(new Set(reads).size, reads.length);
    assert.ok(reads.length <= 4 * frames.length - 3);
  }
});
