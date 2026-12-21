import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieCompilerHarmonicRelease as Swing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { harmonicRelease } from "./harmonicRelease";

test("the rotated hip falls for one second from a vertical rest", () => {
  const g: number = Gravity.STANDARD;
  const input: Swing.IInput = {
    hips: { x: 1, y: 2, z: 3 },
    pivot: { x: 1, y: 2 + g, z: 3 },
    landingRotation: { x: 0, y: 1, z: 0, w: 0 },
    drop: g / 2, floorOffset: 0.1, settle: 0.25,
  };
  const result = harmonicRelease(input);
  assert.ok(result.success);
  // Length g sets the harmonic frequency to one radian per second.
  assert.ok(nclose(result.value.release, Math.PI / 2));
  assert.ok(nclose(result.value.air, 1));
  assert.ok(nclose(result.value.seconds, Math.PI / 2 + 1.25));
  assert.ok(vclose(result.value.landing, { x: 2, y: 0.1 - g / 2, z: 6 }));
  assert.ok(!harmonicRelease({ ...input, pivot: input.hips }).success);
  assert.ok(!harmonicRelease({ ...input, drop: -1 }).success);
  assert.ok(!harmonicRelease({ ...input, settle: -1 }).success);
  assert.ok(!harmonicRelease({ ...input, landingRotation: { x: 0, y: 0, z: 0, w: 0 } }).success);
});
