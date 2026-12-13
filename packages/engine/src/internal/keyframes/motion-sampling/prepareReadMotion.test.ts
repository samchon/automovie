import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareReadMotion } from "./prepareReadMotion";

function key(time: number): IAutoMovieKeyframe {
  return { time, pose: { skeleton: "rig", root: null, joints: [] }, expression: null, easing: "linear", bezier: null };
}

function motion(loop: IAutoMovieMotion["loop"]): IAutoMovieMotion {
  return { id: "m", skeleton: "rig", duration: 4, loop, keyframes: [key(0), key(1), key(4)] };
}

// Read each key's time at an endpoint, and blend between key times inside.
const endpoint = (frame: IAutoMovieKeyframe, index: number) => ({ index, time: frame.time });
const interior = (lo: IAutoMovieKeyframe, hi: IAutoMovieKeyframe, index: number) => (u: number) => ({
  index,
  time: lo.time + (hi.time - lo.time) * u,
});

describe("prepareReadMotion", () => {
  test("skips interpolation only at exact keys, including after a seek", () => {
    let interpolations: number = 0;
    const read: ReturnType<typeof prepareReadMotion<number>> = prepareReadMotion(
      motion("none"),
      (_frame: IAutoMovieKeyframe, index: number): number => index,
      (_lo: IAutoMovieKeyframe, _hi: IAutoMovieKeyframe, index: number) =>
        (): number => {
          ++interpolations;
          return index;
        },
    );
    const cursor: ISegmentCursor = { segment: 0 };
    for (const t of [1, 4, 0, 1, 1]) read(t, cursor);
    assert.equal(interpolations, 0);
    assert.equal(read(1 - Number.EPSILON / 2, cursor), 0);
    assert.equal(read(1 + Number.EPSILON, cursor), 1);
    assert.equal(interpolations, 2);
  });

  test("holds the first and last keys outside the clip", () => {
    const read = prepareReadMotion(motion("none"), endpoint, interior);
    assert.deepEqual(read(-1), { index: 0, time: 0 });
    assert.deepEqual(read(0), { index: 0, time: 0 });
    assert.deepEqual(read(4), { index: 2, time: 4 });
    assert.deepEqual(read(9), { index: 2, time: 4 });
  });

  test("reads the segment around a time, the later one at an exact key", () => {
    const read = prepareReadMotion(motion("none"), endpoint, interior);
    const half = read(0.5);
    assert.equal(half.index, 0);
    assert.ok(nclose(half.time, 0.5, 1e-15));
    assert.equal(read(1).index, 1);
    assert.ok(nclose(read(2.5).time, 2.5, 1e-15));
  });

  test("wraps a repeating clip onto its own clock", () => {
    const read = prepareReadMotion(motion("repeat"), endpoint, interior);
    assert.ok(nclose(read(4.5).time, 0.5, 1e-15));
    assert.equal(read(4.5).index, 0);
  });

  test("reads the same values through a cursor and writes back each interior segment", () => {
    const read = prepareReadMotion(motion("repeat"), endpoint, interior);
    const cursor = { segment: 0 };
    // Forward frames, an exact key, a wrap back to the opening segment and a jump forward.
    for (const [t, segment] of [
      [0.5, 0],
      [1, 1],
      [2.5, 1],
      [4.5, 0],
      [3, 1],
    ] as const) {
      assert.deepEqual(read(t, cursor), read(t), `${t}`);
      assert.equal(cursor.segment, segment, `${t}`);
    }
    // An endpoint read leaves the cursor where the last interior read put it.
    read(4, cursor);
    assert.equal(cursor.segment, 1);
  });

  test("copies the keys at preparation and refuses a clip without keys", () => {
    const source = motion("none");
    const read = prepareReadMotion(source, endpoint, interior);
    source.keyframes[2]!.time = 9;
    assert.deepEqual(read(9), { index: 2, time: 4 });
    assert.throws(() => prepareReadMotion({ ...source, keyframes: [] }, endpoint, interior), /motion "m" must have keyframes to sample/);
  });

  test("indexes uniformly spaced clips directly in O(1) with exact tie and cursor agreement", () => {
    const keys: IAutoMovieKeyframe[] = Array.from(
      { length: 61 },
      (_: unknown, i: number): IAutoMovieKeyframe => key(i / 30),
    );
    const uniform: IAutoMovieMotion = {
      id: "u",
      skeleton: "rig",
      duration: 2,
      loop: "none",
      keyframes: keys,
    };
    const read = prepareReadMotion(uniform, endpoint, interior);
    const cursor: ISegmentCursor = { segment: 0 };
    for (const i of [0, 30, 59, 60, 15, 1, 45, 30]) {
      const exact = read(i / 30, cursor);
      assert.equal(exact.index, i);
      assert.ok(nclose(exact.time, i / 30, 1e-15));
      if (i > 0 && i < 60) assert.equal(cursor.segment, i);
    }
    for (const i of [0, 17, 42, 59]) {
      const mid = (i + 0.5) / 30;
      const sample = read(mid, cursor);
      assert.equal(sample.index, i);
      assert.ok(nclose(sample.time, mid, 1e-15));
      assert.equal(cursor.segment, i);
    }
  });
});
