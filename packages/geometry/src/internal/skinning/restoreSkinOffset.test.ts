import assert from "node:assert/strict";
import { test } from "vitest";

import { restoreSkinOffset } from "./restoreSkinOffset";

/** What the blend makes of an offset. */
function apply(m: ArrayLike<number>, x: ArrayLike<number>): number[] {
  return [0, 1, 2].map((i): number =>
    m[3 * i]! * x[0]! + m[3 * i + 1]! * x[1]! + m[3 * i + 2]! * x[2]!);
}

test("the blend turns the restored offset into the posed displacement", (): void => {
  // Halfway between rest and a turn of 145 degrees about z: the scale across
  // the axis is the cosine of half the turn.
  const angle: number = (145 * Math.PI) / 180;
  const [s, c]: number[] = [Math.sin(angle) / 2, (1 + Math.cos(angle)) / 2];
  const bent: number[] = [c!, -s!, 0, s!, c!, 0, 0, 0, 1];
  const matrices: Float64Array = Float64Array.of(7, 7, 7, 7, 7, 7, 7, 7, 7, ...bent);
  const offsets: Float64Array = Float64Array.of(9, 9, 9, 0.5, 0.25, -1);
  const posed: number[] = [0.02, -0.01, 0.015];
  restoreSkinOffset(matrices, 9, posed[0]!, posed[1]!, posed[2]!, offsets, 3);
  const added: number[] = [offsets[3]! - 0.5, offsets[4]! - 0.25, offsets[5]! + 1];
  apply(bent, added).forEach((x, i): void =>
    assert.ok(Math.abs(x - posed[i]!) < 1e-12, `${i}: ${x}`));
  // Across the axis the blend shrinks by cos(angle / 2), so the offset grows by its inverse.
  const across: number = Math.hypot(posed[0]!, posed[1]!) / Math.cos(angle / 2);
  assert.ok(Math.abs(Math.hypot(...added) - Math.hypot(across, posed[2]!)) < 1e-12);
  assert.deepEqual([...offsets.subarray(0, 3)], [9, 9, 9]);
});

test("an offset grows by the inverse of the scale up to sixteen times", (): void => {
  const longest = (scale: number): number => {
    const offsets: Float64Array = new Float64Array(3);
    restoreSkinOffset(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, scale), 0, 0, 0, 1, offsets, 0);
    return offsets[2]!;
  };
  assert.equal(longest(0.5), 2);
  // A small volume alone damps nothing: all three directions are of one scale.
  const small: Float64Array = new Float64Array(3);
  restoreSkinOffset(Float64Array.of(0.1, 0, 0, 0, 0.1, 0, 0, 0, 0.1), 0, 1, 0, 0, small, 0);
  assert.ok(Math.abs(small[0]! - 10) < 1e-12, `${small[0]}`);
  let last: number = 0;
  for (let k: number = 0; k <= 200; ++k) {
    const reached: number = longest(k / 1600);
    const scale: number = 16 * (k / 1600);
    const expected: number =
      scale >= 1 ? 1600 / k : scale >= 0.5 ? 16 : (16 * scale) / (scale * scale + 0.25);
    assert.ok(Math.abs(reached - expected) < 1e-9, `${k}: ${reached}`);
    // Without a jump between one scale and the next.
    if (k > 0) assert.ok(Math.abs(reached - last) < 0.7, `${k}: ${last} to ${reached}`);
    last = reached;
  }
});

test("a blend collapsed by a half turn keeps the direction it still has", (): void => {
  // The mean of rest and a half turn about z keeps z alone.
  const matrices: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 1);
  const offsets: Float64Array = new Float64Array(3);
  restoreSkinOffset(matrices, 0, 0.02, -0.01, 0.015, offsets, 0);
  assert.equal(offsets[0], 0);
  assert.equal(offsets[1], 0);
  // A damping of 1e-3 takes at most that share from a direction of full scale.
  assert.ok(offsets[2]! <= 0.015 && offsets[2]! >= 0.015 * (1 - 1e-3), `${offsets[2]}`);
});
