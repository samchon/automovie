import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IOneFootRebound } from "./IOneFootRebound";
import { prepareOneFootPushCourse } from "./prepareOneFootPushCourse";

const ROOT: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const V0: IAutoMovieVector3 = { x: 0, y: -0.5, z: 1 };
const PUSH: IOneFootRebound = {
  type: "rebound",
  start: 0,
  pivot: 0.4,
  end: 0.7,
  clockEnd: 1,
  side: "left",
  height: 0,
  depth: 0.2,
  heel: 20,
  velocity: { x: 0, y: 2, z: 1.5 },
};

function close(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number): void {
  assert.ok(Math.abs(a.x - b.x) <= tolerance, `x ${a.x} vs ${b.x}`);
  assert.ok(Math.abs(a.y - b.y) <= tolerance, `y ${a.y} vs ${b.y}`);
  assert.ok(Math.abs(a.z - b.z) <= tolerance, `z ${a.z} vs ${b.z}`);
}

test("compresses to the depth and releases at the rise, travelling at the mean speeds", () => {
  const course = prepareOneFootPushCourse(ROOT, V0, PUSH, 0.2, 0.1, (r: number): number => r);
  assert.equal(course.bottom, 0.4);
  close(course.position(0), ROOT, 1e-12);
  // The horizontal mid velocity is (1 + 1.5) / 2 = 1.25 m/s; the bearing
  // 0.4 s covers (1 + 1.25) / 2 · 0.4 = 0.45 m and the push 0.3 s covers
  // (1.25 + 1.5) / 2 · 0.3 = 0.4125 m.
  close(course.position(0.4), { x: 0, y: 0.8, z: 0.45 }, 1e-12);
  close(course.position(0.7), { x: 0, y: 1.1, z: 0.8625 }, 1e-12);
});

test("passes the pivot at the mid velocity from both sides", () => {
  const course = prepareOneFootPushCourse(ROOT, V0, PUSH, 0.2, 0.1, (r: number): number => r);
  const h: number = 1e-6;
  const at: IAutoMovieVector3 = course.position(0.4);
  const before: IAutoMovieVector3 = course.position(0.4 - h);
  const after: IAutoMovieVector3 = course.position(0.4 + h);
  close({ x: (at.x - before.x) / h, y: (at.y - before.y) / h, z: (at.z - before.z) / h }, { x: 0, y: 0, z: 1.25 }, 1e-4);
  close({ x: (after.x - at.x) / h, y: (after.y - at.y) / h, z: (after.z - at.z) / h }, { x: 0, y: 0, z: 1.25 }, 1e-4);
});

test("rocks only after the pivot, by the share of the push", () => {
  const course = prepareOneFootPushCourse(ROOT, V0, PUSH, 0.2, 0.1, (r: number): number => r * r);
  assert.equal(course.rock(0.39), 0);
  assert.equal(course.rock(0.4), 0);
  assert.ok(Math.abs(course.rock(0.55) - 0.25) <= 1e-12);
  assert.ok(Math.abs(course.rock(0.7) - 1) <= 1e-12);
});

test("refuses endpoint velocities that would turn the quintic back", () => {
  // Descent up to 2.5 · 0.2 / 0.4 = 1.25 m/s and release up to
  // 2.5 · (0.2 + 0.1) / 0.3 = 2.5 m/s keep the derivative's coefficients signed.
  assert.doesNotThrow(() => prepareOneFootPushCourse(ROOT, { ...V0, y: -1.25 }, PUSH, 0.2, 0.1, (r: number): number => r));
  assert.throws(() => prepareOneFootPushCourse(ROOT, { ...V0, y: -1.3 }, PUSH, 0.2, 0.1, (r: number): number => r), AutoMovieMotionHumanRefusal);
  assert.doesNotThrow(() =>
    prepareOneFootPushCourse(ROOT, V0, { ...PUSH, velocity: { x: 0, y: 2.5, z: 1.5 } }, 0.2, 0.1, (r: number): number => r),
  );
  assert.throws(
    () => prepareOneFootPushCourse(ROOT, V0, { ...PUSH, velocity: { x: 0, y: 2.6, z: 1.5 } }, 0.2, 0.1, (r: number): number => r),
    AutoMovieMotionHumanRefusal,
  );
});
