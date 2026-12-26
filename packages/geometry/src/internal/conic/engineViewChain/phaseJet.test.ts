import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { phaseJet } from "./phaseJet";

// x = 2 + s + p^2 / 2 and y = 1 + s p + 3 p, as full-Hessian jets at the origin.
const x = (s: number, p: number): number => 2 + s + (p * p) / 2;
const y = (s: number, p: number): number => 1 + s * p + 3 * p;
const phase = (s: number, p: number): number => AutoMovieGeometryMath.atan2(y(s, p), x(s, p));

test("differentiates atan2 to second order", (): void => {
  const value = phaseJet([[2, 1, 0, 0, 0, 1], [1, 0, 3, 0, 1, 0]]);
  const h: number = 1e-4;
  const expected: number[] = [
    phase(0, 0),
    (phase(h, 0) - phase(-h, 0)) / (2 * h),
    (phase(0, h) - phase(0, -h)) / (2 * h),
    (phase(h, 0) - 2 * phase(0, 0) + phase(-h, 0)) / (h * h),
    (phase(h, h) - phase(h, -h) - phase(-h, h) + phase(-h, -h)) / (4 * h * h),
    (phase(0, h) - 2 * phase(0, 0) + phase(0, -h)) / (h * h),
  ];
  // The arc tangent of 1/2 is 0.46364760900080611...
  assert.equal(value[0], 0.4636476090008061);
  for (let i: number = 1; i < 6; i++) assert.ok(Math.abs(value[i]! - expected[i]!) < 1e-6, `${i}: ${value[i]} vs ${expected[i]}`);
});
