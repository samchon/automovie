import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Carry a cut's angular offset across a second axis of motion.
 *
 * Scenarios:
 *
 * 1. At and before the cut, the carried X rotation composes before the live
 *    target's Z rotation. Partway through, the two axes carry different
 *    amounts of the position and rate offsets.
 * 2. Repeated and reverse reads give the same result. The decay ends at the
 *    live target's own rotation, keeping its quaternion sign.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the noncommuting carried and live rotations, the cut and decay boundaries, and order-independent reads.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares one public angular continuation from typed rotations and samples it repeatedly, including before the cut and at the end.
 * @evidence contracts/development/testing.md#independent-expectations Derives the two half-decay components from the quintic and composes their exponential with the live Z rotation component by component, preserving its sign.
 */
export function test_engine_motion_inertial_rotation(): void {
  const duration: number = 0.3;
  const step: number = 0.1;
  const start: number = Math.PI / 5;
  const rate: number = (Math.PI / 6) / step;
  const cut: IAutoMovieQuaternion = {
    x: Math.sin(start / 2),
    y: 0,
    z: 0,
    w: Math.cos(start / 2),
  };
  const next: IAutoMovieQuaternion = {
    x: 0,
    y: Math.sin((-rate * step) / 2),
    z: 0,
    w: Math.cos((-rate * step) / 2),
  };
  const target: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const live: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: -Math.sin(Math.PI / 8),
    w: -Math.cos(Math.PI / 8),
  };
  const read: (t: number, q: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    AutoMovieEngineMotionSampling.prepareInertialRotation(
      [cut, cut],
      [target, next],
      step,
      duration,
      true,
    );
  const half: number = duration / 2;
  const halfX: number = (3 * start) / 16;
  const halfY: number = (rate * duration) / 32;
  for (const [time, x, y] of [
    [0, start, 0],
    [half, halfX, halfY],
    [duration, 0, 0],
    [-1, start, 0],
    [half, halfX, halfY],
  ] as const) {
    const angle: number = Math.hypot(x, y);
    const sine: number = angle === 0 ? 0 : Math.sin(angle / 2) / angle;
    const w: number = Math.cos(angle / 2);
    const actual: IAutoMovieQuaternion = read(time, live);
    TestValidator.predicate(
      `the carried rotation at ${time} s acts before the live target`,
      nclose(actual.x, sine * (x * live.w + y * live.z), 1e-12) &&
        nclose(actual.y, sine * (y * live.w - x * live.z), 1e-12) &&
        nclose(actual.z, w * live.z, 1e-12) &&
        nclose(actual.w, w * live.w, 1e-12),
    );
  }
}
