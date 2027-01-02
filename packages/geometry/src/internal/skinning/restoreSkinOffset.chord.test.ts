import assert from "node:assert/strict";
import { test } from "vitest";

import { restoreSkinOffset } from "./restoreSkinOffset";

/** What a row-major 3 x 3 blend does to an offset. */
function apply(m: ArrayLike<number>, x: ArrayLike<number>): number[] {
  return [0, 1, 2].map((i): number =>
    m[3 * i]! * x[0]! + m[3 * i + 1]! * x[1]! + m[3 * i + 2]! * x[2]!);
}

test("a held point at (0.2, -0.4) follows the chord of a 45 degree turn about the origin", (): void => {
  const point: readonly [number, number] = [0.2, -0.4];
  const angle: number = Math.PI / 4;
  const turned: readonly [number, number] = [
    point[0] * Math.cos(angle) - point[1] * Math.sin(angle),
    point[0] * Math.sin(angle) + point[1] * Math.cos(angle),
  ];
  const displacement: readonly [number, number] = [turned[0] - point[0], turned[1] - point[1]];
  // Linear blending of rest and the 45 degree turn scales every direction by cos(22.5 deg) and rotates by 22.5 deg.
  const scale: number = Math.cos(angle / 2);
  const half: number = angle / 2;
  const blend: Float64Array = Float64Array.of(
    scale * Math.cos(half), -scale * Math.sin(half), 0,
    scale * Math.sin(half), scale * Math.cos(half), 0,
    0, 0, 1,
  );
  // Independently invert the linear map on the displacement plane.
  const determinant: number = scale * scale;
  const expectedX: number = (blend[0]! * displacement[0] + blend[3]! * displacement[1]) / determinant;
  const expectedY: number = (blend[1]! * displacement[0] + blend[4]! * displacement[1]) / determinant;
  const offsets: Float64Array = new Float64Array(3);
  const short: number = restoreSkinOffset(blend, 0, displacement[0], displacement[1], 0, offsets, 0);
  assert.equal(short, 0);
  assert.ok(Math.abs(offsets[0]! - expectedX) < 1e-12, `${offsets[0]} vs ${expectedX}`);
  assert.ok(Math.abs(offsets[1]! - expectedY) < 1e-12, `${offsets[1]} vs ${expectedY}`);
  const reached: number[] = apply(blend, offsets);
  assert.ok(Math.abs(reached[0]! - displacement[0]) < 1e-12);
  assert.ok(Math.abs(reached[1]! - displacement[1]) < 1e-12);
});

test("an explicit greatest length of 16 bounds the offset even where the unrestricted inverse would exceed it", (): void => {
  const scale: number = 1 / 32;
  const matrix: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, scale);
  const limited: Float64Array = new Float64Array(3);
  const short: number = restoreSkinOffset(matrix, 0, 0, 0, 1, limited, 0, 16);
  const length: number = Math.hypot(limited[0]!, limited[1]!, limited[2]!);
  assert.ok(Math.abs(length - 16) < 1e-9, `limited offset length ${length}`);
  // The returned shortfall is the residual after blending the limited offset.
  const reachedZ: number = scale * limited[2]!;
  assert.ok(Math.abs(short - Math.abs(1 - reachedZ)) < 1e-12, `${short} vs ${1 - reachedZ}`);
});

test("a length budget of 16 and a relative gain of 16 have different domains", () => {
  const blend = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1 / 32);
  for (const z of [1, 0.25]) {
    for (const longest of [Infinity, 16, 16 * z]) {
      const result = new Float64Array(3);
      const residual = restoreSkinOffset(blend, 0, 0, 0, z, result, 0, longest);
      const expected = longest === Infinity ? 16 * z : Math.min(32 * z, longest);
      assert.ok(Math.abs(result[2]! - expected) < 1e-9);
      assert.ok(Math.abs(residual - Math.abs(z - result[2]! / 32)) < 1e-12);
      assert.equal(result[2]! / z > 16 + 1e-9, longest < Infinity && longest > 16 * z);
    }
  }
});

test("a physical half turn separates absolute offset length from relative gain", () => {
  const scale = 33 / 64 - 31 / 64;
  const matrix = Float64Array.of(1, 0, 0, 0, scale, 0, 0, 0, scale);
  for (const z of [1, 0.25]) {
    for (const [limit, gain] of [[Infinity, 16], [16, z === 1 ? 16 : 32], [16 * z, 16]] as const) {
      const offsets = new Float64Array(3);
      const short = restoreSkinOffset(matrix, 0, 0, 0, z, offsets, 0, limit);
      assert.ok(Math.abs(offsets[2]! / z - gain) < 1e-9);
      assert.ok(Math.abs(short - z * (1 - gain / 32)) < 1e-12);
      assert.ok(Math.abs(short - Math.abs(z - scale * offsets[2]!)) < 1e-12);
    }
  }
});

test("oblique half-angle blends retain the transverse residual across the damping threshold", () => {
  // Rodrigues rotation about (3/5,4/5,0), averaged with identity.
  for (const degrees of [179.4, 179.5, 179.6, 180]) {
    const angle = degrees * Math.PI / 180;
    const c = Math.cos(angle);
    const s = degrees === 180 ? 0 : Math.sin(angle);
    const d = (1 - c) / 2;
    const blend = Float64Array.of(
      1 - 0.64 * d, 0.48 * d, 0.4 * s,
      0.48 * d, 1 - 0.36 * d, -0.3 * s,
      -0.4 * s, 0.3 * s, (1 + c) / 2,
    );
    const offsets = new Float64Array(3);
    const capped = new Float64Array(3);
    const miss = restoreSkinOffset(blend, 0, 0, 0, 0.01, capped, 0);
    const actual = apply(blend, capped);
    const scale = Math.cos(angle / 2);
    assert.ok(Math.abs(miss - 0.01 / (1 + 1024 * scale * scale)) < 1e-12);
    assert.ok(Math.abs(Math.hypot(actual[0]!, actual[1]!, actual[2]! - 0.01) - miss) < 1e-12);
    const short = restoreSkinOffset(blend, 0, 0, 0, 0.01, offsets, 0, 1000);
    const reached = apply(blend, offsets);
    const expected = 0.01 * Math.max(0, 1 - Math.cos(angle / 2) / Math.sin(Math.PI / 720));
    assert.ok(Math.abs(short - expected) < 1e-12, String(degrees));
    assert.ok(Math.abs(Math.hypot(reached[0]!, reached[1]!, reached[2]! - 0.01) - expected) < 1e-12);
  }
});

test("default gain 16 preserves axial accuracy after a cyclic rotation", () => {
  // A half turn about x with weights 33/64 and 31/64 leaves x unchanged
  // and scales y and z by 1/32. A common rotation maps (x,y,z) to (z,x,y).
  const blend = Float64Array.of(0, 0, 1 / 32, 1, 0, 0, 0, 1 / 32, 0);
  for (const sign of [1, -1]) {
    const out = Float64Array.of(7, 0, 0, 0, 9);
    const short = restoreSkinOffset(blend, 0, 3 * sign, 2, -4 * sign, out, 1);
    assert.deepEqual([...out], [7, 2, -64 * sign, 48 * sign, 9]);
    assert.deepEqual(apply(blend, out.subarray(1, 4)), [1.5 * sign, 2, -2 * sign]);
    assert.equal(short, 2.5);
  }
});

test("default gain preserves the oblique axis and caps only compressed directions", () => {
  // An orthogonal basis (3,4,0)/5, (-4,3,0)/5 and z. The first axis
  // carries the whole displacement, the other two share a scale.
  for (const [s, gain] of [[0, 0], [1 / 64, 12.8], [1 / 32, 16],
    [3 / 64, 16], [1 / 16, 16], [1 / 8, 8]] as const) {
    const blend = Float64Array.of(
      0.36 + 0.64 * s, 0.48 * (1 - s), 0,
      0.48 * (1 - s), 0.64 + 0.36 * s, 0, 0, 0, s,
    );
    const out = new Float64Array(3);
    const short = restoreSkinOffset(blend, 0, -0.2, 1.4, 1, out, 0);
    assert.ok(Math.abs(0.6 * out[0]! + 0.8 * out[1]! - 1) < 1e-12);
    assert.ok(Math.abs(-0.8 * out[0]! + 0.6 * out[1]! - gain) < 1e-12);
    assert.ok(Math.abs(out[2]! - gain) < 1e-12);
    assert.ok(Math.abs(short - Math.SQRT2 * (1 - s * gain)) < 1e-12);
  }
});
