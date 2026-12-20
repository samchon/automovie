import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePlayback } from "./preparePlayback";

function dense(): IAutoMovieMotion {
  return { id: "dense", skeleton: "rig", duration: 63, loop: "none",
    keyframes: Array.from({ length: 64 }, (_, time) => ({
      time, pose: {
        skeleton: "rig", joints: [], root: { ...Transform.identity(), translation: { x: time * 0.5, y: 0, z: 0 } },
      },
      expression: { preset: "happy", intensity: 1, blendshapes: null }, easing: "linear", bezier: null,
    })),
  };
}

test("segment hints preserve exact, reversed, repeated and shuffled reads", () => {
  const motion = dense();
  let reads = 0;
  const first = motion.keyframes[0]!;
  motion.keyframes[0] = { ...first, get time() { ++reads; return 0; } };
  const result = preparePlayback(motion);
  assert.ok(result.success);
  const times = Array.from({ length: 253 }, (_, i) => i / 4);
  const shuffled = times.map((_, i) => times[(i * 37 + 11) % times.length]!);
  const sequence = [...times, ...[...times].reverse(), ...shuffled, ...Array<number>(5).fill(12.25)];
  assert.equal(reads, 1);
  for (const time of sequence) {
    const sample = result.value.read(time);
    assert.ok(sample.success);
    assert.ok(Object.is(sample.value.pose.root?.translation.x, time * 0.5));
  }
  assert.equal(reads, 1);
});

test("mirror playback, asymmetric easing and invalid times are independent in batches", () => {
  const motion = dense();
  motion.loop = "mirror";
  motion.keyframes[0]!.bezier = [0.1, 0.8, 0.5, 0.9];
  motion.keyframes[0]!.easing = "cubicBezier";
  const result = preparePlayback(motion);
  assert.ok(result.success);
  const times = [125.5, NaN, 0.5, 0, 63, 0.5];
  const samples = result.value.batch(times);
  assert.deepEqual(samples, times.map(result.value.read));
  assert.equal(samples[1]?.success, false);
  assert.deepEqual(samples[0], samples[2]);
  const half = samples[2]!;
  assert.ok(half.success && half.value.pose.root && half.value.pose.root.translation.x > 0.25);
  half.value.pose.root.translation.x = 10;
  assert.deepEqual(samples[5], result.value.read(0.5));
  assert.notDeepEqual(half, result.value.read(0.5));
});
