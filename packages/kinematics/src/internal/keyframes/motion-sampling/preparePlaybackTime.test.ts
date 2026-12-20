import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { AutoMovieMotionLoop } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

const prepareNormalizeClipTime = AutoMovieGeometryKeyframesOperations.prepareNormalizeClipTime;
const preparePlaybackTime = AutoMovieGeometryKeyframesOperations.preparePlaybackTime;

describe("preparePlaybackTime", () => {
  test("selects scalar native seconds at the exact clamped and looped boundaries", () => {
    const clamped = prepareNormalizeClipTime(4, "none");
    const repeat = prepareNormalizeClipTime(4, "repeat");
    const mirror = prepareNormalizeClipTime(4, "mirror");
    const before = 4 - 2 * Number.EPSILON;
    const after = 4 + 4 * Number.EPSILON;
    for (const [t, held, wrapped, reflected] of [
      [4, 4, 0, 4],
      [-1, 0, 3, 1],
      [before, before, before, before],
      [after, 4, 4 * Number.EPSILON, 4 - 4 * Number.EPSILON],
      [8, 4, 0, 0],
      [-0, 0, 0, 0],
      [Infinity, 4, NaN, NaN],
      [-Infinity, 0, NaN, NaN],
      [NaN, NaN, NaN, NaN],
      [4, 4, 0, 4],
    ] as const) {
      assert.equal(clamped(t), held);
      assert.equal(repeat(t), wrapped);
      assert.equal(mirror(t), reflected);
    }
    assert.equal(prepareNormalizeClipTime(-0, "mirror")(Infinity), 0);
    assert.equal(prepareNormalizeClipTime(-2, "repeat")(NaN), 0);
  });

  test("shares arithmetic and admission with native metadata at extreme seconds", () => {
    const loops: readonly AutoMovieMotionLoop[] = ["none", "repeat", "mirror"];
    const largest = Number.MAX_VALUE;
    const durations = [0, 0.1, Number.MIN_VALUE, largest / 2, largest, Infinity, NaN];
    for (const duration of durations) {
      for (const loop of loops) {
        const full = preparePlaybackTime({
          source: { start: 0, end: Math.max(0, duration) },
          placement: { offset: 0, scale: 1 },
          parent: { start: -Infinity, end: Infinity },
          loop: duration > 0 ? loop : "none",
        });
        if (!full.success) {
          assert.throws(() => prepareNormalizeClipTime(duration, loop), {
            message: full.errors.map(({ fix }) => fix).join(" "),
          });
          continue;
        }
        assert.ok(full.value);
        const read = full.value("after");
        const scalar = prepareNormalizeClipTime(duration, loop);
        for (const t of [
          duration,
          -duration,
          1.25,
          largest,
          -largest,
          duration / 2,
          -duration / 2,
          0,
          -0,
          Infinity,
          -Infinity,
          NaN,
          duration,
        ])
          assert.equal(scalar(t), read(t).time);
      }
    }
  });

  test("reuses full clock seams and returns independent interior records", () => {
    const full = preparePlaybackTime({
      source: { start: 0, end: 4 },
      placement: { offset: 10, scale: -2 },
      parent: { start: 3, end: 18 },
      loop: "repeat",
    });
    assert.ok(full.success && full.value !== null);
    const read = full.value("after");
    const first = read(14);
    assert.deepEqual(first, { time: 2, side: "before", rate: -0.5 });
    assert.deepEqual(read(18), { time: 0, side: "after", rate: 0 });
    assert.equal(read(10), read(10));
    assert.notEqual(first, read(14));
    assert.deepEqual(first, { time: 2, side: "before", rate: -0.5 });
  });
});
