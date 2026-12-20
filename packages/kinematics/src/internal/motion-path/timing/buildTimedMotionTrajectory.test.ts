import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { buildTimedMotionTrajectory } from "./buildTimedMotionTrajectory";

function refusal(samples: IAutoMovieMotionTrajectory.ISample[]): string {
  const result = buildTimedMotionTrajectory(samples);
  assert.ok(!result.success);
  return result.errors[0]!.path;
}

describe("buildTimedMotionTrajectory", () => {
  const line: IAutoMovieMotionTrajectory.ISample[] = [
    { time: 0, x: 0, z: 0 },
    { time: 1, x: 0, z: 2 },
    { time: 2, x: 0, z: 4 },
  ];

  test("passes evenly timed collinear samples at constant speed", () => {
    const result = buildTimedMotionTrajectory(line);
    assert.ok(result.success);
    const plan = result.value;
    assert.ok(Math.abs(plan.length - 4) < 1e-12);
    assert.ok(Math.abs(plan.end - 2) < 1e-12);
    for (const t of [0.25, 1, 1.6]) {
      assert.ok(Math.abs(plan.at(t).distance - 2 * t) < 1e-9, `t = ${t}`);
      assert.ok(Math.abs(plan.at(t).placement.translation.z - 2 * t) < 1e-9);
    }
  });

  test("preserves a constant velocity exactly, including the declared speed boundary", () => {
    const speed: number = 2.69;
    const duration: number = 20 / speed;
    const result = buildTimedMotionTrajectory([
      { time: 0, x: 0, z: 0 },
      { time: duration, x: 0, z: 20 },
    ]);
    assert.ok(result.success);
    const plan = result.value;
    assert.equal(plan.length, 20);
    assert.equal(plan.peak, speed);
    assert.equal(plan.when(20), duration);
    assert.equal(plan.when(10), duration / 2);
    for (const t of [duration, 0.2, duration / 2, 0, 0.2, ...plan.knots]) {
      const state = plan.at(t);
      assert.equal(state.speed, speed);
      assert.equal(state.acceleration, 0);
      assert.equal(state.jerk, 0);
      assert.equal(state.distance, state.placement.translation.z);
    }
    const adjacent = buildTimedMotionTrajectory([
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 0, z: speed + 2 ** -51 },
    ]);
    assert.ok(adjacent.success);
    assert.ok(adjacent.value.peak > speed);
  });

  test("keeps the grade and facing of a uniform climb across uneven sample times", () => {
    const result = buildTimedMotionTrajectory([
      { time: 2, x: -1, y: 3, z: 8 },
      { time: 3, x: -4, y: 7, z: 8 },
      { time: 6, x: -13, y: 19, z: 8 },
    ]);
    assert.ok(result.success);
    const plan = result.value;
    assert.equal(plan.length, 20);
    assert.equal(plan.peak, 5);
    assert.equal(plan.when(-1), 2);
    assert.equal(plan.when(21), 6);
    assert.deepEqual(plan.at(3).placement.translation, { x: -4, y: 7, z: 8 });
    const middle = plan.at(plan.when(10));
    assert.deepEqual(middle.placement.translation, { x: -7, y: 11, z: 8 });
    assert.equal(middle.grade, 4 / 3);
    assert.equal(middle.speed, 5);
    assert.equal(middle.curvature, 0);
    assert.deepEqual(middle.placement.rotation, plan.at(6).placement.rotation);
  });

  test("meets every sample at its own time", () => {
    const samples: IAutoMovieMotionTrajectory.ISample[] = [
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 1, z: 2 },
      { time: 2.5, x: 3, z: 2.5 },
      { time: 3, x: 4, z: 4 },
    ];
    const result = buildTimedMotionTrajectory(samples);
    assert.ok(result.success);
    const plan = result.value;
    for (const sample of samples) {
      const { x, z } = plan.at(sample.time).placement.translation;
      assert.ok(Math.abs(x - sample.x) + Math.abs(z - sample.z) < 1e-9);
    }
  });

  test("refuses fewer than two samples and a time that does not increase", () => {
    assert.equal(refusal([line[0]!]), "$input.samples");
    assert.equal(refusal([line[0]!, { time: 0, x: 1, z: 1 }]), "$input.samples[1].time");
  });
});
