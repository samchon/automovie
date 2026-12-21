import { nclose } from "@automovie/config";
import type { IAutoMovieMotionOccurrence, IAutoMovieWaterSurfaceGerstner } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindWaterSurface } from "./bindWaterSurface";

const occurrence: IAutoMovieMotionOccurrence = {
  root: "ocean", path: ["repeat", "surface"], iterations: [3],
};

test("binds waves once, preserving the film clock through reversed reads", () => {
  let reads: number = 0;
  const wave: IAutoMovieWaterSurfaceGerstner.IWave = {
    amplitude: 2, steepness: 0, direction: { x: 1, y: 0, z: 0 },
    get length(): number { ++reads; return 2 * Math.PI; },
  };
  const result = bindWaterSurface(occurrence, {
    type: "gerstner", level: 1, waves: [wave],
  }).value;
  assert.ok(result.success && result.value.surface);
  const at = result.value.surface.at;
  assert.ok(nclose(at(Math.PI / Math.sqrt(9.80665))(0, 0).height, -1, 1e-12));
  assert.ok(nclose(at(0)(0, 0).height, 3, 1e-12));
  assert.equal(reads, 1);

  const bad = bindWaterSurface(occurrence, {
    type: "gerstner", level: 1, waves: [wave, { ...wave, amplitude: -1 }],
  }).value;
  assert.ok(!bad.success);
  assert.deepEqual(bad.errors[0]!.segments, ["repeat", "surface", "displacement", "waves", 1, "amplitude"]);
  assert.deepEqual(bad.errors[0]!.iterations, [3]);
});

test("reads a translated wake with the stamp's original bow height", () => {
  const result = bindWaterSurface(occurrence, {
    type: "wake", speed: 5, length: 3.8, height: 1.45,
  }).value;
  assert.ok(result.success && result.value.surface);
  const at = result.value.surface.at;
  const bow: number = 1.45 * Math.exp(-((0.3 / 0.85) ** 2))
    - 0.55 * Math.exp(-((1.7 / 1.5) ** 2));
  assert.ok(nclose(at(1)(0, 7.4).height, bow, 1e-12));
  const side: number = at(0)(1.5, -3).height;
  assert.ok(Math.abs(side) > 1e-6);
  assert.ok(nclose(at(0)(-1.5, -3).height, side, 1e-12));
});
