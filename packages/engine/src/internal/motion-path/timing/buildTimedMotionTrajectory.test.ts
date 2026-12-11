import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { buildTimedMotionTrajectory } from "./buildTimedMotionTrajectory";
import { MotionTrajectoryFailure } from "./MotionTrajectoryFailure";

function refusal(samples: IAutoMovieMotionTrajectory.ISample[]): string {
  try {
    buildTimedMotionTrajectory(samples);
  } catch (error) {
    if (error instanceof MotionTrajectoryFailure) return error.errors[0]!.path;
    throw error;
  }
  return "";
}

describe("buildTimedMotionTrajectory", () => {
  const line: IAutoMovieMotionTrajectory.ISample[] = [
    { time: 0, x: 0, z: 0 },
    { time: 1, x: 0, z: 2 },
    { time: 2, x: 0, z: 4 },
  ];

  test("passes evenly timed collinear samples at constant speed", () => {
    const plan = buildTimedMotionTrajectory(line);
    assert.ok(Math.abs(plan.length - 4) < 1e-12);
    assert.ok(Math.abs(plan.end - 2) < 1e-12);
    for (const t of [0.25, 1, 1.6]) {
      assert.ok(Math.abs(plan.at(t).distance - 2 * t) < 1e-9, `t = ${t}`);
      assert.ok(Math.abs(plan.at(t).placement.translation.z - 2 * t) < 1e-9);
    }
  });

  test("meets every sample at its own time", () => {
    const samples: IAutoMovieMotionTrajectory.ISample[] = [
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 1, z: 2 },
      { time: 2.5, x: 3, z: 2.5 },
      { time: 3, x: 4, z: 4 },
    ];
    const plan = buildTimedMotionTrajectory(samples);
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
