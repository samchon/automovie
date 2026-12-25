import type { IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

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
