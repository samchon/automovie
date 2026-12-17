import { nclose } from "@automovie/config";
import type { IAutoMovieMotionTrack, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMotionTrack } from "./prepareMotionTrack";

test("a negative endpoint representative follows the short positive 120 degree rotation", (): void => {
  // The authored quaternion uses the opposite representative. A long-arc
  // implementation has the same end rotation but fails the intermediate axis.
  const half: number = Math.PI / 3;
  const negative: number = -Math.sin(half) / 3;
  const track: IAutoMovieMotionTrack = prepareMotionTrack({
    type: "curve", source: "turn", start: "a", end: "b", shape: "linear",
    keys: {
      type: "rotation",
      channel: { type: "rotation", name: "root", entity: "vehicle", fromFrame: "local", toFrame: "world" },
      from: { x: 0, y: 0, z: 0, w: 1 },
      to: { x: negative, y: 2 * negative, z: 2 * negative, w: -Math.cos(half) },
    },
  }, -2, 6);
  assert.ok(track.type === "rotation");
  // Multiplication by 73 permutes all 257 samples, including both limits.
  for (let i: number = 0; i < 257; ++i) {
    const u: number = ((73 * i) % 257) / 256;
    const q: IAutoMovieQuaternion = track.at(-2 + 8 * u);
    assert.ok(nclose(Math.hypot(q.x, q.y, q.z, q.w), 1));
    const sign: number = q.w < 0 ? -1 : 1;
    const component: number = sign * Math.sin(half * u) / 3;
    assert.ok(nclose(q.x, component));
    assert.ok(nclose(q.y, 2 * component));
    assert.ok(nclose(q.z, 2 * component));
    assert.ok(nclose(q.w, sign * Math.cos(half * u)));
    q.x = NaN;
  }
  assert.equal(track.at(-3).x, 0);
  assert.equal(track.at(7).x, negative);
});

test("a point hold ignores seek order and returns detached samples", (): void => {
  const track: IAutoMovieMotionTrack = prepareMotionTrack({
    type: "hold", source: "rest", start: "t", end: "t",
    constant: { type: "position",
      channel: { type: "position", name: "root", entity: "vehicle", frame: "world" },
      value: { x: -0, y: 1, z: 2 } },
  }, 1, 1);
  assert.ok(track.type === "position");
  track.at(1).z = NaN;
  for (const time of [5, 0, 1, -1])
    assert.deepEqual(track.at(time), { x: -0, y: 1, z: 2 });
  assert.throws((): unknown => track.at(Number.POSITIVE_INFINITY), RangeError);
});
