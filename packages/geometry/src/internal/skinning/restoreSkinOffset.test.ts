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

/** The scale across the axis of a blend halfway to a turn of 179.5 degrees. */
const FLATTEST: number = Math.sin(Math.PI / 720);

test("an offset grows by the inverse of the scale until half a degree before the half turn with a finite budget", (): void => {
  const longest = (scale: number): number => {
    const offsets: Float64Array = new Float64Array(3);
    restoreSkinOffset(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, scale), 0, 0, 0, 1, offsets, 0, 1000);
    return offsets[2]!;
  };
  assert.equal(longest(0.5), 2);
  // A small volume alone damps nothing: all three directions are of one scale.
  const small: Float64Array = new Float64Array(3);
  restoreSkinOffset(Float64Array.of(0.1, 0, 0, 0, 0.1, 0, 0, 0, 0.1), 0, 1, 0, 0, small, 0);
  assert.ok(Math.abs(small[0]! - 10) < 1e-12, `${small[0]}`);
  let last: number = 0;
  for (let k: number = 0; k <= 200; ++k) {
    // The scale and the offset as shares of the flattest scale and of its inverse.
    const scale: number = k / 100;
    const reached: number = longest(scale * FLATTEST) * FLATTEST;
    const compressed = scale * FLATTEST;
    const gain = new Float64Array(3);
    const residual = restoreSkinOffset(Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, compressed),
      0, 0, 0, 1, gain, 0);
    // The full sweep lies below 1/32. The optimum balances residual and
    // a penalty equal to the square of one thirty-second of the offset.
    assert.ok(Math.abs(compressed * residual - gain[2]! / 1024) < 1e-12);
    assert.ok(Math.abs(1 - compressed * gain[2]! - residual) < 1e-12);
    assert.ok(gain[2]! >= 0 && gain[2]! <= 16);
    const expected: number =
      scale >= 1 ? 1 / scale : scale >= 0.5 ? 1 : scale / (scale * scale + 0.25);
    assert.ok(Math.abs(reached - expected) < 1e-9, `${k}: ${reached}`);
    // Without a jump between one scale and the next.
    if (k > 0) assert.ok(Math.abs(reached - last) < 0.041, `${k}: ${last} to ${reached}`);
    last = reached;
  }
});

test("a blend tells how far it stays short only within half a degree of the half turn with a finite budget", (): void => {
  for (const [degrees, share] of [
    [179.4, 0],
    [179.5, 0],
    // The offset is as long as at 179.5 degrees and is flattened by sin(0.2 deg) instead of sin(0.25 deg).
    [179.6, 1 - Math.sin(Math.PI / 900) / FLATTEST],
    [180, 1],
  ] as const) {
    const angle: number = (degrees * Math.PI) / 180;
    // The mean of rest and the turn about z is a turn by half of it, times this scale.
    const scale: number = degrees === 180 ? 0 : Math.sin((Math.PI - angle) / 2);
    const [s, c]: number[] = [scale * Math.sin(angle / 2), scale * Math.cos(angle / 2)];
    const matrix: Float64Array = Float64Array.of(c!, -s!, 0, s!, c!, 0, 0, 0, 1);
    const offset: Float64Array = new Float64Array(3);
    const capped = new Float64Array(3);
    const miss = restoreSkinOffset(matrix, 0, 0.006, -0.008, 0, capped, 0);
    const actual = apply(matrix, capped);
    assert.ok(Math.abs(miss - 0.01 / (1 + 1024 * scale * scale)) < 1e-12);
    assert.ok(Math.abs(Math.hypot(actual[0]! - 0.006, actual[1]! + 0.008) - miss) < 1e-12);
    const short: number = restoreSkinOffset(matrix, 0, 0.006, -0.008, 0, offset, 0, 1000);
    assert.ok(Math.abs(short - 0.01 * share) < 1e-12, `${degrees}: ${short}`);
    const reached: number[] = apply(matrix, offset);
    assert.ok(Math.abs(Math.hypot(reached[0]! - 0.006, reached[1]! + 0.008) - short) < 1e-12);
  }
});

test("an offset of a stated greatest length comes as near as that length allows", (): void => {
  const scale: number = 0.01;
  const matrix: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, scale);
  const at = (z: number): { offset: Float64Array; short: number } => {
    const offset: Float64Array = new Float64Array(3);
    return { offset, short: restoreSkinOffset(matrix, 0, 0.9, 0, z, offset, 0, 2) };
  };
  // An offset of (0.9, 0, 1) needs no limit.
  const free = at(0.01);
  assert.ok(Math.abs(free.offset[0]! - 0.9) < 1e-12 && Math.abs(free.offset[2]! - 1) < 1e-12);
  assert.equal(free.short, 0);
  // An offset of (0.9, 0, 10) would be too long.
  const { offset, short } = at(0.1);
  assert.ok(Math.abs(Math.hypot(...offset) - 2) < 1e-9, `${offset}`);
  const missed: number[] = [0.9 - offset[0]!, 0.1 - scale * offset[2]!];
  assert.ok(Math.abs(short - Math.hypot(...missed)) < 1e-12);
  // No other offset of that length comes nearer.
  for (let k: number = 0; k < 720; ++k) {
    const angle: number = (k * Math.PI) / 360;
    const other: number = Math.hypot(0.9 - 2 * Math.cos(angle), 0.1 - scale * 2 * Math.sin(angle));
    assert.ok(other >= short - 1e-9, `${k}: ${other}`);
  }
});

test("a blend collapsed by a half turn keeps the direction it still has", (): void => {
  // The mean of rest and a half turn about z keeps z alone.
  const matrices: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 1);
  const offsets: Float64Array = new Float64Array(3);
  restoreSkinOffset(matrices, 0, 0.02, -0.01, 0.015, offsets, 0);
  assert.equal(offsets[0], 0);
  assert.equal(offsets[1], 0);
  assert.equal(offsets[2], 0.015);
  assert.ok(offsets[2]! <= 0.015 && offsets[2]! >= 0.015 * (1 - 1e-5), `${offsets[2]}`);
});
