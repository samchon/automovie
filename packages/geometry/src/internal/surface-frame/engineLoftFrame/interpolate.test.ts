import assert from "node:assert/strict";
import { test } from "vitest";

import { interpolate } from "./interpolate";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

const S: number = Math.SQRT1_2;
const FLAT: IAutoMovieLoftSectionFrame = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] };
// FLAT turned a quarter about +Y: +X goes to −Z and +Z to +X.
const TURNED: IAutoMovieLoftSectionFrame = { origin: [0, 10, 0], u: [0, 0, -1], v: [1, 0, 0] };

test("follows the cubic Hermite origin between layers", () => {
  const b: IAutoMovieLoftSectionFrame = { origin: [0, 10, 0], u: [1, 0, 0], v: [0, 0, 1] };
  // Matching end tangents of the chord make the Hermite curve the chord.
  const mid: IAutoMovieLoftSectionFrame = interpolate(FLAT, b, [0, 10, 0], [0, 10, 0], 0.5);
  assert.deepEqual(mid.origin, [0, 5, 0]);
  // h00 = 0.5, h10 = 0.125, h01 = 0.5, h11 = −0.125 at t = 0.5.
  const bent: IAutoMovieLoftSectionFrame = interpolate(FLAT, b, [8, 0, 0], [0, 0, 0], 0.5);
  assert.deepEqual(bent.origin, [1, 5, 0]);
});

test("keeps equal orientations by reference when neither end turns", () => {
  const b: IAutoMovieLoftSectionFrame = { origin: [0, 10, 0], u: [1, 0, 0], v: [0, 0, 1] };
  const mid: IAutoMovieLoftSectionFrame = interpolate(FLAT, b, [0, 10, 0], [0, 10, 0], 0.3, [0, 0, 0], [0, 0, 0]);
  assert.equal(mid.u, FLAT.u);
  assert.equal(mid.v, FLAT.v);
});

test("slerps the orientation without end angular velocities", () => {
  const mid: IAutoMovieLoftSectionFrame = interpolate(FLAT, TURNED, [0, 10, 0], [0, 10, 0], 0.5);
  // Half of the quarter turn about +Y.
  const u: number[] = [S, 0, -S];
  const v: number[] = [S, 0, S];
  for (let k: number = 0; k < 3; k++) {
    assert.ok(Math.abs(mid.u[k]! - u[k]!) < 1e-14);
    assert.ok(Math.abs(mid.v[k]! - v[k]!) < 1e-14);
  }
});

test("meets both end frames", () => {
  const end: IAutoMovieLoftSectionFrame = interpolate(FLAT, TURNED, [0, 10, 0], [0, 10, 0], 1);
  assert.deepEqual(end.origin, TURNED.origin);
  for (let k: number = 0; k < 3; k++) {
    assert.ok(Math.abs(end.u[k]! - TURNED.u[k]!) < 1e-14);
    assert.ok(Math.abs(end.v[k]! - TURNED.v[k]!) < 1e-14);
  }
  const start: IAutoMovieLoftSectionFrame = interpolate(FLAT, TURNED, [0, 10, 0], [0, 10, 0], 0);
  assert.deepEqual(start.u, [1, 0, 0]);
  assert.deepEqual(start.v, [0, 0, 1]);
});

test("equals slerp when both end velocities are the constant turn", () => {
  // World rate of the quarter turn about +Y is (0, π/2, 0) per unit t.
  const w: [number, number, number] = [0, Math.PI / 2, 0];
  const a: IAutoMovieLoftSectionFrame = interpolate(FLAT, TURNED, [0, 10, 0], [0, 10, 0], 0.25, w, w);
  const angle: number = (Math.PI / 2) * 0.25;
  const u: number[] = [Math.cos(angle), 0, -Math.sin(angle)];
  for (let k: number = 0; k < 3; k++) assert.ok(Math.abs(a.u[k]! - u[k]!) < 1e-14);
});
