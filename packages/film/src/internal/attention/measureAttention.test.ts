import type { IAutoMoviePerformanceReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureAttention } from "./measureAttention";

const ATTENTION_BONES = {
  hips: { x: 0, y: 0.95, z: 0 },
  chest: { x: 0, y: 1.38, z: 0 },
  leftUpperArm: { x: -0.2, y: 1.42, z: 0 },
  leftLowerArm: { x: -0.21, y: 1.12, z: 0 },
  leftHand: { x: -0.22, y: 0.85, z: 0 },
  rightUpperArm: { x: 0.2, y: 1.42, z: 0 },
  rightLowerArm: { x: 0.21, y: 1.12, z: 0 },
  rightHand: { x: 0.22, y: 0.85, z: 0 },
  leftUpperLeg: { x: -0.1, y: 0.92, z: 0 },
  leftLowerLeg: { x: -0.1, y: 0.48, z: 0 },
  leftFoot: { x: -0.1, y: 0.06, z: 0 },
  rightUpperLeg: { x: 0.1, y: 0.92, z: 0 },
  rightLowerLeg: { x: 0.1, y: 0.48, z: 0 },
  rightFoot: { x: 0.1, y: 0.06, z: 0 },
};

const ATHLETIC_GUARD_BONES = {
  hips: { x: 0, y: 0.78, z: 0 },
  chest: { x: 0, y: 1.18, z: 0.14 },
  leftUpperArm: { x: -0.22, y: 1.22, z: 0.14 },
  leftLowerArm: { x: -0.42, y: 1.1, z: 0.3 },
  leftHand: { x: -0.5, y: 1.18, z: 0.48 },
  rightUpperArm: { x: 0.22, y: 1.22, z: 0.14 },
  rightLowerArm: { x: 0.42, y: 1.1, z: 0.3 },
  rightHand: { x: 0.5, y: 1.18, z: 0.48 },
  leftUpperLeg: { x: -0.16, y: 0.76, z: 0 },
  leftLowerLeg: { x: -0.22, y: 0.44, z: 0.18 },
  leftFoot: { x: -0.26, y: 0.06, z: 0.02 },
  rightUpperLeg: { x: 0.16, y: 0.76, z: 0 },
  rightLowerLeg: { x: 0.22, y: 0.44, z: 0.18 },
  rightFoot: { x: 0.26, y: 0.06, z: 0.02 },
};

function performer(
  id: string, joints: Readonly<Record<string, IAutoMovieVector3>>, dx: number = 0,
): IAutoMoviePerformanceReader.ISubject {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  return {
    id, placement: null, root: { position: { x: dx, y: 0, z: 0 }, rotation },
    frames: Object.entries(joints).map(([name, point]): IAutoMoviePerformanceReader.IFrame => ({
      type: "joint", performer: id, path: [name],
      world: { translation: { ...point, x: point.x + dx }, rotation, scale: { x: 1, y: 1, z: 1 } },
    })),
    bones: null, polygon: null, motion: null, clinical: null, velocity: null, angularVelocity: null,
    surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null,
  };
}

test("reports every pose that stays still, except a declared hold, from one sample per instant", (): void => {
  const interval = { start: 2, end: 6 };
  let reads: number = 0;
  const result = measureAttention({
    performance: {
      interval,
      read({ filmSecond }) {
        ++reads;
        return { success: true, value: {
          filmSecond, shapes: [], flights: [], inHand: [], effects: [], groupContacts: [],
          performers: [
            performer("stiff", ATTENTION_BONES, 5),
            performer("guard", ATHLETIC_GUARD_BONES),
            performer("brief", filmSecond < 3 ? ATTENTION_BONES : ATHLETIC_GUARD_BONES),
            performer("beat", ATTENTION_BONES),
            performer("walking", ATTENTION_BONES, filmSecond),
          ],
        } };
      },
    },
    subjects: ["stiff", "guard", "brief", "beat", "walking"],
    interval, holds: [{ subject: "beat", ...interval }],
  });
  assert.ok(result.success);
  assert.equal(reads, 17);
  assert.deepEqual(result.value.map(({ subject, start, end, duration, limit }) => [subject, start, end, duration, limit]), [
    ["stiff", 2, 6, 4, 1.5], ["guard", 2, 6, 4, 1.5], ["brief", 3, 6, 3, 1.5],
  ]);
  const heights: number[] = Object.values(ATTENTION_BONES).map(({ y }) => y);
  const { point } = result.value[0]!;
  assert.ok(Math.abs(point.x - 5) < 1e-12);
  assert.ok(Math.abs(point.y - heights.reduce((sum, y) => sum + y, 0) / heights.length) < 1e-12);
});

test("keeps both inclusive reporting thresholds around an intentional hold", (): void => {
  const interval = { start: 2, end: 6 };
  const result = measureAttention({
    performance: {
      interval,
      read({ filmSecond }) {
        return { success: true, value: {
          filmSecond, shapes: [], flights: [], inHand: [], effects: [], groupContacts: [], performers: [performer("actor", ATTENTION_BONES)],
        } };
      },
    },
    interval, subjects: ["actor"], holds: [{ subject: "actor", start: 3.5, end: 4.5 }],
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.map(({ start, end }) => [start, end]), [[2, 3.5], [4.5, 6]]);
});

test("locates both unavailable subjects and unprepared joints on the original film clock", (): void => {
  const interval = { start: 2, end: 6 };
  const result = measureAttention({
    performance: {
      interval,
      read({ filmSecond }) {
        return { success: true, value: {
          filmSecond, shapes: [], flights: [], inHand: [], effects: [], groupContacts: [], performers: [performer("incomplete", {})],
        } };
      },
    },
    interval, subjects: ["missing", "incomplete"],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => [error.path, error.location]), [
    ["$input.subjects[0]", { subject: "missing", filmTime: 2 }],
    ["$input.subjects[1]", { subject: "incomplete", filmTime: 2 }],
  ]);
});
