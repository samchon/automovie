import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySkinOffsetOperations } from "@automovie/geometry";

test("damped inverse matches exact diagonal singular-value damping within a micron", (): void => {
  // Two equally weighted rotations scale the bend plane by the cosine of
  // half their separation. Half a degree short of collapse sets the limit.
  const scale = Math.cos(((180 - 0.5) * Math.PI) / 360);
  for (const sigma of [0, scale / 4, scale / 2, 3 * scale / 4, scale, 0.005, 0.02, 0.04, 0.055, 0.08, 0.5]) {
    const matrix: Float64Array = Float64Array.from([
      1, 0, 0,
      0, 1, 0,
      0, 0, sigma,
    ]);
    const out: Float64Array = new Float64Array(3);
    const short = AutoMovieGeometrySkinOffsetOperations.restoreSkinOffset(matrix, 0, 0.01, -0.02, 0.05, out, 0);
    // s / (s^2 + k) <= 1 / scale requires k >= s (scale - s) for
    // every s >= sigma. The parabola peaks at half the limiting scale.
    const peak = Math.max(sigma, scale / 2);
    const damping = Math.max(0, peak * (scale - peak));
    const expectedZ: number = (sigma * 0.05) / (sigma * sigma + damping);
    const expectedX: number = 0.01 / (1 + damping);
    const expectedY: number = -0.02 / (1 + damping);
    assert.ok(Math.abs(out[0]! - expectedX) < 1e-6, `sigma ${sigma} x: ${out[0]} vs ${expectedX}`);
    assert.ok(Math.abs(out[1]! - expectedY) < 1e-6, `sigma ${sigma} y: ${out[1]} vs ${expectedY}`);
    assert.ok(Math.abs(out[2]! - expectedZ) < 1e-6, `sigma ${sigma} z: ${out[2]} vs ${expectedZ}`);
    const residual = Math.hypot(out[0]! - 0.01, out[1]! + 0.02, out[2]! * sigma - 0.05);
    assert.ok(Math.abs(short - residual) < 1e-6);
    if (sigma < scale) assert.ok(short > 0);
    if (sigma > scale) assert.equal(short, 0);
  }
});

test("an equal blend reaches the gain limit half a degree before a half turn", () => {
  const limit = Math.cos(179.5 * Math.PI / 360);
  for (const degrees of [179, 179.5, 179.625]) {
    // Average the identity and a rotation about z. The rotated rest
    // offset lies along x after the blend, shortened by cos(angle / 2).
    const angle = degrees * Math.PI / 180;
    const c = (1 + Math.cos(angle)) / 2;
    const s = Math.sin(angle) / 2;
    const matrix = Float64Array.of(c, -s, 0, s, c, 0, 0, 0, 1);
    const out = new Float64Array(3);
    const short = AutoMovieGeometrySkinOffsetOperations.restoreSkinOffset(matrix, 0, 0.01, 0, 0, out, 0);
    const scale = Math.cos(angle / 2);
    const length = 0.01 / Math.max(limit, scale);
    assert.ok(Math.abs(Math.hypot(...out) - length) < 1e-6);
    assert.ok(Math.abs(c * out[0]! - s * out[1]! - length * scale) < 1e-6);
    assert.ok(Math.abs(s * out[0]! + c * out[1]!) < 1e-6);
    assert.ok(Math.abs(short - (0.01 - length * scale)) < 1e-6);
  }
});
