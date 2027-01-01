import type { IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmCamera } from "../../services/AutoMovieFilmCamera";
import { prepareAdjustments } from "./prepareAdjustments";

type Input = Parameters<typeof prepareAdjustments>[0];

const SHOT: Input = {
  lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
  exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
};

function turn(
  pointer: string,
  times: number[],
  values: number[],
  interpolation: IAutoMovieTrack["interpolation"] = "linear",
): IAutoMovieTrack {
  return { channel: { kind: "pointer", pointer, valueType: "scalar" }, times, values, interpolation };
}

test("a lens and an exposure change together, and the rest of the camera stays", (): void => {
  const read = prepareAdjustments({ ...SHOT, adjustments: [
    turn("/lens/focalLength", [0, 2], [35, 85]), turn("/exposure/aperture", [1, 2], [4, 8]),
  ] }, 3);
  assert.ok(read.success);
  const middle: ReturnType<typeof read.value> = read.value(1);
  assert.deepEqual(middle.lens, { ...SHOT.lens, focalLength: 60 });
  assert.deepEqual(middle.exposure, SHOT.exposure);
  assert.equal(read.value(1.5).exposure.aperture, 6);
  assert.equal(read.value(3).lens.focalLength, 85);
  assert.equal(SHOT.lens.focalLength, 35);
});

test("a step is read before and after the instant at which it is made", (): void => {
  const read = prepareAdjustments({ ...SHOT, adjustments: [turn("/exposure/iso", [0, 1], [100, 400], "step")] }, 2);
  assert.ok(read.success);
  assert.deepEqual([read.value(1, "left"), read.value(1), read.value(1, "right")].map(({ exposure }) => exposure.iso), [100, 400, 400]);
});

test("a left limit reads the immediate predecessor and preserves zero and tiny instants", (): void => {
  const predecessor: number = 1.5 - 2 ** -52;
  const read = prepareAdjustments({ ...SHOT, adjustments: [
    turn("/exposure/iso", [0, predecessor, 1.5], [100, 200, 400], "step"),
  ] }, 2);
  assert.ok(read.success);
  assert.equal(read.value(1.5, "left").exposure.iso, 200);
  assert.equal(read.value(1.5).exposure.iso, 400);
  assert.equal(read.value(1.5, "right").exposure.iso, 400);
  assert.equal(read.value(predecessor).exposure.iso, 200);
  assert.equal(read.value(0, "left").exposure.iso, 100);
  const tiny = prepareAdjustments({ ...SHOT, adjustments: [
    turn("/exposure/iso", [0, Number.MIN_VALUE], [100, 400], "step"),
  ] }, 1);
  assert.ok(tiny.success);
  assert.equal(tiny.value(Number.MIN_VALUE, "left").exposure.iso, 100);
  assert.equal(tiny.value(Number.MIN_VALUE).exposure.iso, 400);
});

test("a lens step gives different projections on its two sides", (): void => {
  const read = prepareAdjustments({ ...SHOT, adjustments: [
    turn("/lens/focalLength", [0, 1.5], [50, 25], "step"),
  ] }, 2);
  assert.ok(read.success);
  const left = read.value(1.5, "left").lens;
  const right = read.value(1.5).lens;
  assert.equal(left.focalLength, 50);
  assert.equal(right.focalLength, 25);
  const leftGate = AutoMovieFilmCamera.projection(left);
  const rightGate = AutoMovieFilmCamera.projection(right);
  assert.ok(leftGate && rightGate);
  assert.notDeepEqual(leftGate, rightGate);
});

test("a track that turns nothing is told and left out, and the others stay", (): void => {
  const read = prepareAdjustments({ ...SHOT, adjustments: [
    turn("/lens/focalLength", [0, 2], [35, 85]),
    turn("/lens/focalLength", [0], [20]),
    turn("/lens/color", [0], [1]),
    turn("/exposure/iso", [0, 5], [100, 200]),
    turn("/exposure/shutter", [0, 1], [0.02, 0]),
  ] }, 2);
  assert.ok(!read.success);
  assert.deepEqual(read.errors.map(({ segments }) => segments), [
    ["adjustments", 1, "channel"], ["adjustments", 2, "channel"], ["adjustments", 3], ["adjustments", 4, "values"],
  ]);
  const end = read.value!(2);
  assert.equal(end.lens.focalLength, 85);
  assert.deepEqual(end.exposure, SHOT.exposure);
});

test("a shot that turns nothing has nothing to read", (): void => {
  assert.equal(prepareAdjustments(SHOT, 2).value, null);
});

test("a continuous lens reaches the cut while ISO holds its preceding step", () => {
  const before = 1.5 - 2 ** -52;
  const read = prepareAdjustments({ ...SHOT, adjustments: [
    turn("/lens/focalLength", [before, 1.5], [50, 25]),
    turn("/exposure/iso", [before, 1.5], [100, 400], "step"),
  ] }, 2);
  assert.ok(read.success);
  for (const [time, side, focal, iso] of [
    [1.5, "right", 25, 400], [1.5, "left", 25, 100],
    [before, "right", 50, 100], [1.5, "left", 25, 100],
  ] as const) {
    const value = read.value(time, side);
    assert.deepEqual([value.lens.focalLength, value.exposure.iso], [focal, iso]);
  }
});
