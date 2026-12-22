import assert from "node:assert/strict";

import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import { test } from "vitest";

import { keyWearerCorrection } from "./keyWearerCorrection";

const TOLERANCE: number = 2.5e-4;

const bend = (angle: number, x: number = 0): Frame[] => [{
  position: { x, y: 1, z: 0 }, rotation: Q.normalize({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) }),
}];
/** A belly that swells by a centimetre per radian and a fold that opens past half a radian. */
const correct = ([{ rotation }]: readonly Frame[]): Float64Array => {
  const angle: number = 2 * Math.asin(rotation.z);
  return Float64Array.of(0, 0, 0.01 * angle, 0.02 * Math.max(0, angle - 0.5), 0, 0);
};

test("a skin that stands still is corrected at both ends only", () => {
  let solved: number = 0;
  const at = keyWearerCorrection(Array.from({ length: 500 }, () => bend(0.6)), (row) => {
    ++solved;
    return correct(row);
  }, TOLERANCE);
  assert.equal(solved, 2);
  assert.deepEqual(at(123), correct(bend(0.6)));
});

test("a swinging limb keeps its correction within the tolerance at every step", () => {
  const frames: Frame[][] = Array.from({ length: 481 }, (_, i) => bend(0.6 * Math.sin(i / 240 * 2 * Math.PI), i / 240));
  let solved: number = 0;
  const at = keyWearerCorrection(frames, (row) => {
    ++solved;
    return correct(row);
  }, TOLERANCE);
  // The fold begins and ends with a kink, which takes many solutions of its own.
  assert.ok(solved < frames.length / 2, `${solved}`);
  for (const [step, row] of frames.entries()) {
    const [got, exact] = [at(step), correct(row)];
    for (let k: number = 0; k < 6; k += 3)
      assert.ok(Math.hypot(...[0, 1, 2].map((i) => got[k + i]! - exact[k + i]!)) <= TOLERANCE + 1e-12, `${step}`);
  }
});

test("a skin does not move at all once its wearer stands, wherever the keys lie", () => {
  const frames: Frame[][] = Array.from({ length: 60 }, (_, i) => bend(Math.min(i, 12) * 0.001));
  const at = keyWearerCorrection(frames, correct, TOLERANCE);
  const standing: Float64Array = at(12).slice();
  for (let step: number = 13; step < 60; ++step) assert.deepEqual(at(step), standing);
});

test("a single step is corrected once", () => {
  assert.deepEqual(keyWearerCorrection([bend(0.7)], correct, TOLERANCE)(0), correct(bend(0.7)));
});
