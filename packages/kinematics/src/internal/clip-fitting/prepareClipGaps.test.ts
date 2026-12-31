import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { createChain } from "../test/clip-fitting/createChain";
import { measureArmMiss } from "../test/clip-fitting/measureArmMiss";
import { readArmKeys } from "../test/clip-fitting/readArmKeys";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { compareClipPoses } from "./compareClipPoses";
import { measureClipReach } from "./measureClipReach";
import { prepareClipBody } from "./prepareClipBody";
import { prepareClipGaps } from "./prepareClipGaps";
import { prepareClipRows } from "./prepareClipRows";
import { sweepClipPose } from "./sweepClipPose";

/** A number and its rate for a second. */
type Moving = readonly [value: number, rate: number];

/** Metres along the first axis, and degrees of the root and of both joints. */
type Sample = readonly [place: Moving, root: Moving, shoulder: Moving, elbow: Moving];

/** Allowance for the rounding of both readings. */
const ROUNDING: number = 1e-12;

/** Bound the middle one of three gaps, with the first and the last sample as the keys. */
function boundMiddle(samples: readonly Sample[]) {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1, 1], () => ({
    type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }],
  })) }));
  const times: readonly number[] = samples.map((_, time) => time);
  const frames = times.map((time) => ({
    time, jumps: false, places: new Float64Array(), turns: new Float64Array(), mirrors: new Float64Array(), numbers: new Float64Array(),
  }));
  const poses: readonly IClipPose[] = samples.map(([[x], [root], [shoulder], [elbow]]) => {
    const half: number = AutoMovieGeometryMath.radians(root) / 2;
    return { root: Float64Array.of(x, 0, 0, 0, 0, Math.sin(half), Math.cos(half)), values: Float64Array.of(shoulder, elbow) };
  });
  const rates: readonly IClipPoseRate[] = samples.map(([[, x], [, root], [, shoulder], [, elbow]]) => ({
    travel: Float64Array.of(x, 0, 0), turning: Float64Array.of(0, 0, AutoMovieGeometryMath.radians(root)), values: Float64Array.of(shoulder, elbow),
  }));

  const reach: Float64Array = measureClipReach(rig, [], frames, poses, rates);
  assert.deepEqual([...reach], [2, 2, 1]);
  const rows = prepareClipRows(frames, poses, rates);
  const gapOf = prepareClipGaps(rig, [], reach);
  const place = prepareClipBody(rig);
  const missOf = (pose: IClipPose, at: number) =>
    compareClipPoses(place(sweepClipPose(rig, pose)), place(sweepClipPose(rig, poses[at]!)));
  const joinedAt = (at: number): IClipPose => {
    const { numbers } = rows.join(0, 3, at);
    const length: number = Math.hypot(...numbers.slice(3, 7));
    return { root: numbers.slice(0, 7).map((value, i) => (i < 3 ? value : value / length)), values: numbers.slice(7) };
  };
  const [sum, placed] = [{ distance: 0, turn: 0 }, { distance: 0, turn: 0 }];
  const widen = (known: { distance: number; turn: number }, distance: number, turn: number): void => {
    known.distance = Math.max(known.distance, distance);
    known.turn = Math.max(known.turn, turn);
  };
  for (const [at, next] of [[1, 2], [2, 1]] as const) {
    const gap = gapOf({
      known: rows.sample(at),
      joined: rows.join(0, 3, at),
      far: () => ({ known: rows.sample(next), joined: rows.join(0, 3, next) }),
      step: (next - at) / 3,
    });
    const whole = gap.sum();
    widen(sum, whole.distance, whole.turn);
    for (const [pose, isInner] of [[joinedAt(at), false], [gap.control(), true]] as const) {
      if (pose === null) continue;
      const miss = missOf(pose, at);
      const beyond = gap.beyond(isInner);
      widen(placed, miss.distance + beyond.distance, AutoMovieGeometryMath.radians(miss.angle) + beyond.turn);
    }
  }

  const [recorded, joined] = [times, [0, 3]].map((kept) => readArmKeys(times, { kept, poses, rates }));
  const actual = { distance: 0, turn: 0 };
  for (let i: number = 0; i <= 4096; ++i) {
    const { distance, angle } = measureArmMiss(recorded!(1 + i / 4096), joined!(1 + i / 4096));
    widen(actual, distance, AutoMovieGeometryMath.radians(angle));
  }
  return { sum, placed, actual };
}

const STILL = [0, 0] as const;

describe("The miss of joined cubics between two samples", (): void => {
  test("one joint that is off by a cubic misses as much as its greatest control at its arm", (): void => {
    // The controls of the shoulder are 0.4, 0.4 + 0.3 / 3, 0.2 + 0.3 / 3 and 0.2 degrees.
    const { sum, actual } = boundMiddle([
      [STILL, STILL, STILL, STILL],
      [STILL, STILL, [0.4, 0.3], STILL],
      [STILL, STILL, [0.2, -0.3], STILL],
      [STILL, STILL, STILL, STILL],
    ]);
    assert.ok(Math.abs(sum.turn - AutoMovieGeometryMath.radians(0.5)) < ROUNDING);
    assert.ok(Math.abs(sum.distance - 2 * AutoMovieGeometryMath.radians(0.5)) < ROUNDING);
    assert.ok(actual.turn <= sum.turn && actual.distance <= sum.distance);
  });

  test("placed poses count joints that are off to opposite sides only for what is left", (): void => {
    const { sum, placed, actual } = boundMiddle([
      [STILL, STILL, STILL, STILL],
      [STILL, STILL, [0.4, 0], [-0.4, 0]],
      [STILL, STILL, [0.4, 0], [-0.4, 0]],
      [STILL, STILL, STILL, STILL],
    ]);
    // The upper link is off by 0.4 degrees and the lower one keeps its attitude, so the tip moves by the arm of 1 m.
    assert.ok(Math.abs(sum.turn - AutoMovieGeometryMath.radians(0.8)) < ROUNDING);
    assert.ok(placed.turn < AutoMovieGeometryMath.radians(0.41) && placed.distance < AutoMovieGeometryMath.radians(0.41));
    assert.ok(actual.turn <= placed.turn + ROUNDING && actual.distance <= placed.distance + ROUNDING);
  });

  test.each([
    ["a root that turns by a third of a right angle for each sample", [
      [STILL, [0, 30], STILL, STILL],
      [STILL, [30.4, 29.5], STILL, STILL],
      [STILL, [59.7, 30.6], STILL, STILL],
      [STILL, [90, 30], STILL, STILL],
    ]],
    ["a turning root under joints that turn the other way", [
      [[0, 0.5], [0, 30], [0, -30], [0, 45]],
      [[0.52, 0.48], [30.3, 29.6], [-30.4, -30.5], [45.3, 44]],
      [[0.99, 0.51], [60.2, 30.5], [-59.8, -29.4], [89.6, 45.7]],
      [[1.5, 0.5], [90, 30], [-90, -30], [135, 45]],
    ]],
    ["an elbow that stretches between both samples", [
      [STILL, STILL, STILL, [-270, 180]],
      [STILL, STILL, [0.5, 0], [-90, 180]],
      [STILL, STILL, [0.5, 0], [90, 180]],
      [STILL, STILL, STILL, [270, 180]],
    ]],
  ] satisfies [string, Sample[]][])("both bounds enclose the miss of %s at 4,097 seconds", (_name, samples): void => {
    const { sum, placed, actual } = boundMiddle(samples);
    assert.ok(actual.distance > 1e-4);
    assert.ok(actual.turn > 1e-4);
    for (const bound of [sum, placed]) {
      assert.ok(Number.isFinite(bound.distance) && Number.isFinite(bound.turn));
      assert.ok(actual.distance <= bound.distance + ROUNDING && actual.turn <= bound.turn + ROUNDING, JSON.stringify({ sum, placed, actual }));
    }
  });
});
