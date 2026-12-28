import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { crop } from "./crop";
import { occlusion } from "./occlusion";
import { pinhole } from "./pinhole";

test("keeps the principal point of the applied shifted perspective", (): void => {
  const input: IAutoMovieInspectionCamera.IProjectionIdentity = {
    width: 320, height: 180, layers: 1,
    worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -2, -3, -4, 1],
    viewToClip: [2, 0, 0, 0, 0, 4, 0, 0, 0.5, -0.5, -2, -1, 0, 0, -1, 0],
  };
  const result: ReturnType<typeof pinhole> = pinhole(input);
  assert.ok(result.success);
  assert.deepEqual(result.value.translation, { x: -2, y: 3, z: 4 });
  assert.equal(result.value.cx, 80);
  assert.equal(result.value.cy, 45);
  assert.equal(result.value.fx, 320);
  assert.equal(result.value.fy, 360);
  assert.equal(pinhole({ ...input, viewToClip: input.worldToView }).success, false);
  assert.equal(pinhole({ ...input, worldToView: [2, ...input.worldToView.slice(1)] }).success, false);
  assert.equal(pinhole({ ...input, worldToView: [1, 1, ...input.worldToView.slice(2)] }).success, false);

  // Valid binary32 (WebGL Float32Array) 30-degree Y-rotation has |axis|^2 - 1 ~= -2.72e-8,
  // which falls inside UNIT_TOLERANCE (1e-6) but fails the old 1e-12 check.
  const c: number = Math.fround(Math.cos(Math.PI / 6));
  const s: number = Math.fround(Math.sin(Math.PI / 6));
  const float32Rotated: IAutoMovieInspectionCamera.IProjectionIdentity = {
    ...input,
    worldToView: [
      c, 0, -s, 0,
      0, 1, 0, 0,
      s, 0, c, 0,
      0, 0, -4, 1,
    ],
  };
  const rotatedResult = pinhole(float32Rotated);
  assert.equal(rotatedResult.success, true);

  // Positive control: basis error beyond UNIT_TOLERANCE (1e-6) is still rejected.
  const sheared: IAutoMovieInspectionCamera.IProjectionIdentity = {
    ...input,
    worldToView: [
      1 + 1e-5, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      -2, -3, -4, 1,
    ],
  };
  assert.equal(pinhole(sheared).success, false);
});

test("grades the blocked fraction inclusively and rejects invalid evidence", (): void => {
  assert.equal(crop().value?.whole, true);
  assert.equal(crop({ left: 0.5, right: 0.5, top: 0, bottom: 1 }).success, false);
  // What reaches past the picture is cut to it, and nothing is left of what lies outside.
  const cut: ReturnType<typeof crop> = crop({ left: -0.5, right: 0.5, top: 0.25, bottom: 3 });
  assert.deepEqual(cut.value, { crop: { left: 0, right: 0.5, top: 0.25, bottom: 1 }, whole: false });
  assert.equal(cut.warnings?.length, 1);
  assert.equal(crop({ left: 0, right: 1, top: 0, bottom: 1 }).warnings, undefined);
  assert.equal(crop({ left: 1.5, right: 2, top: 0, bottom: 1 }).success, false);
  assert.equal(occlusion({ framing: "possible", pixels: { isolated: 100, visible: 20 },
    maxOcclusionRatio: 0.8 }).value?.status, "within-limit");
  assert.equal(occlusion({ framing: "possible", pixels: { isolated: 0, visible: 0 } }).value?.status, "no-target-pixels");
  assert.equal(occlusion({ framing: "possible", pixels: { isolated: 0, visible: 1 } }).success, false);
  assert.equal(occlusion({ framing: "possible", witnesses: { clear: -1, blocked: 0 } }).success, false);
});
