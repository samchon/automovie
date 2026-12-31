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
