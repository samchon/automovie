import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { gapToHumanSkin } from "./gapToHumanSkin";

test("ray intersection stops at the derived skin tolerance in fewer probes than 1e-9", (): void => {
  // Cylinder of radius 50 mm along Y, queried from an oblique point outside it.
  const radius: number = 50;
  let calls: number = 0;
  const tube = {
    placeOf: ([, y]: AutoMovieVector3Tuple): number | null => (y >= 0 && y <= 200 ? y / 200 : null),
    over: ([x, , z]: AutoMovieVector3Tuple): number => {
      ++calls;
      return AutoMovieGeometryMath.hypot(x, z) - radius;
    },
  };
  // Ray from (80, 100, 30) along (-0.8, 0, -0.6) enters the cylinder along a secant chord.
  const start: AutoMovieVector3Tuple = [80, 100, 30];
  const way: AutoMovieVector3Tuple = [0.8, 0, 0.6];
  // Exact negative distance along `way`: |(80 + 0.8t, 30 + 0.6t)| = 50.
  // t^2 + 2*(80*0.8 + 30*0.6)*t + (80^2 + 30^2 - 50^2) = 0 -> t^2 + 164t + 4800 = 0
  // -> t = (-164 + sqrt(164^2 - 19200)) / 2 = (-164 + sqrt(7696)) / 2 ≈ -38.13647
  const exact: number = (-164 + Math.sqrt(164 * 164 - 19200)) / 2;

  calls = 0;
  const derived = gapToHumanSkin(tube, start, way, 100);
  const derivedCalls: number = calls;
  assert.ok(derived !== null);
  assert.ok(Math.abs(derived - exact) < 0.01, `${derived} vs ${exact}`);
  assert.ok(derivedCalls <= 8, `${derivedCalls} over calls at default 0.01 mm`);

  // Positive control: the old 1e-9 tolerance required strictly more probes.
  calls = 0;
  const tight = gapToHumanSkin(tube, start, way, 100, undefined, 1e-9);
  const tightCalls: number = calls;
  assert.ok(tight !== null);
  assert.ok(Math.abs(tight - exact) < 1e-9);
  assert.ok(tightCalls > 8, String(tightCalls));
  assert.notEqual(derived, tight);
  for (const distance of [derived, tight]) {
    assert.ok(humanApproximation.size(distance, exact));
    assert.ok(humanApproximation.position([80 + 0.8 * distance, 100, 30 + 0.6 * distance],
      [80 + 0.8 * exact, 100, 30 + 0.6 * exact], radius));
  }
});
