import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { mixEvent } from "./mixEvent";

const event: IAutoMovieProductionSoundEvent = {
  id: "a",
  shot: "entry",
  event: "arrival",
  kind: "arrival",
  frame: 0,
  timeSeconds: 0,
  emitter: { x: 1, y: 0, z: 0 },
  listener: { x: 0, y: 0, z: 0 },
  distanceMeters: 1,
  memberCount: 4,
  spreadRadiusMeters: 0,
  densityGain: 2,
  pan: 1,
  attenuation: 0.25,
  seed: 7,
};

test("adds a panned arrival impulse to the existing mix at the last stereo tick", (): void => {
  const pcm: Float32Array = Float32Array.of(1, -1, 0.25, 0.125);
  // The sine starts at zero. Four uncorrelated sources double the
  // half-scale impulse before the quarter-gain distance loss.
  mixEvent(pcm, 48_000, event, (): number => 1);
  assert.deepEqual([...pcm], [1, -1, 0.25, 0.375]);
});

test("uses the propagated arrival and gains and skips trimmed events before reading the clock", (): void => {
  const propagation: IAutoMovieProductionSoundEvent.IPropagation = {
    profile: "outdoors",
    arrivalFrame: 1,
    arrivalTimeSeconds: 1 / 24,
    distanceGain: 0.125,
    highFrequencyGain: 0.5,
    boundary: "carried-across-cut",
  };
  const pcm: Float32Array = new Float32Array(4);
  mixEvent(pcm, 48_000, { ...event, pan: -1, propagation }, (frame: number): number => frame);
  // The filter passes half of the onset. Propagation replaces the dry gain.
  assert.deepEqual([...pcm], [0, 0, 0.0625, 0]);
  mixEvent(pcm, 48_000, {
    ...event,
    propagation: { ...propagation, boundary: "trimmed-at-segment" },
  }, (): never => assert.fail("a trimmed source has no onset"));
  assert.deepEqual([...pcm], [0, 0, 0.0625, 0]);
});
