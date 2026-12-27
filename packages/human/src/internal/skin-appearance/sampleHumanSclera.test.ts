import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EYE_PATTERN } from "./HUMAN_EYE_PATTERN";
import { measureHumanConjunctiva } from "./measureHumanConjunctiva";
import { sampleHumanSclera } from "./sampleHumanSclera";
import { tintHumanSclera } from "./tintHumanSclera";

const WHITE: AutoMovieVector3Tuple = [0.94, 0.94, 0.95];

/** Radius of the globe over that of the iris, about 12 mm over 5.9 mm. */
const EQUATOR: number = 2.05;

const SIZE: number = 512;
const SCALE: number = 0.009;

function sample(radius: number): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  sampleHumanSclera(radius, 0, EQUATOR, WHITE, [1, 1, 1], out);
  return out;
}

/** Mean factors between two radii, iris radii. */
function mean(tint: Float32Array, from: number, to: number): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = [0, 0, 0];
  let count: number = 0;
  for (let y: number = 0; y < SIZE; ++y)
    for (let x: number = 0; x < SIZE; ++x) {
      const r: number = SCALE * AutoMovieGeometryMath.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2);
      if (r < from || r > to) continue;
      ++count;
      for (let c: number = 0; c < 3; ++c) sum[c]! += tint[3 * (SIZE * y + x) + c]!;
    }
  return [sum[0] / count, sum[1] / count, sum[2] / count];
}

test("the white darkens at the limbus, and the back of the globe keeps the prepared white", (): void => {
  for (let c: number = 0; c < 3; ++c) assert.ok(sample(1.01)[c]! < 0.9 * sample(1.3)[c]!);
  assert.deepEqual(sample(1.2 * EQUATOR), WHITE);
});

test("the white reddens toward the equator, where the wall behind the lids goes on in its colour", (): void => {
  const tint: Float32Array = tintHumanSclera(SIZE, SCALE, 0, HUMAN_EYE_PATTERN);
  const inner: AutoMovieVector3Tuple = mean(tint, 1.1, 1.3);
  const outer: AutoMovieVector3Tuple = mean(tint, 0.9 * EQUATOR, EQUATOR);
  assert.ok(outer[0] / outer[1] > 1.1 * inner[0] / inner[1], `${outer[0] / outer[1]} ${inner[0] / inner[1]}`);
  measureHumanConjunctiva(tint, SIZE, SCALE, EQUATOR).forEach((value: number, c: number): void =>
    assert.ok(Math.abs(value - outer[c]!) < 1e-6));
});

test("vessels cross the white as thin lines and keep off the iris", (): void => {
  const tint: Float32Array = tintHumanSclera(SIZE, SCALE, 0, HUMAN_EYE_PATTERN);
  let marked: number = 0;
  let whole: number = 0;
  for (let y: number = 0; y < SIZE; ++y)
    for (let x: number = 0; x < SIZE; ++x) {
      const r: number = SCALE * AutoMovieGeometryMath.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2);
      if (r < 1.4 || r > 1.9) continue;
      ++whole;
      // A vessel takes up to 33 bytes of 190 from the green, and no other part as much beside the red.
      const at: number = 3 * (SIZE * y + x);
      if (tint[at + 1]! / tint[at]! < 0.7) ++marked;
    }
  assert.ok(marked / whole > 0.005 && marked / whole < 0.3, `${marked / whole}`);
});

test("an eye without redness shows neither a vessel nor a red corner", (): void => {
  const tint: Float32Array = tintHumanSclera(64, 0.07, 0, { ...HUMAN_EYE_PATTERN, redness: 0 });
  // Only the grey and the slow variation of the tissue is left, at most 12 bytes of 190.
  for (let i: number = 0; i < tint.length; i += 3) assert.ok(tint[i + 1]! / tint[i]! > 0.8);
});

test("another person has other vessels", (): void => {
  const [one, other]: Float32Array[] = [0, 1].map((seed: number): Float32Array =>
    tintHumanSclera(64, 0.07, seed, HUMAN_EYE_PATTERN));
  assert.ok(one!.some((value: number, i: number): boolean => Math.abs(value - other![i]!) > 0.05));
});
