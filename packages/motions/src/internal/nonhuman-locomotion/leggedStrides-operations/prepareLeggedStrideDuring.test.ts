import { AutoMovieEngineMotionCycle, AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionCycle } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ILeggedStride } from "./ILeggedStride";
import { prepareLeggedStrideDuring } from "./prepareLeggedStrideDuring";

/** A clock of strides `length` metres long along a steady 1 m/s straight of 20 m. */
function clock(length: number): IAutoMovieMotionCycle.IPlannedDistance {
  const planned = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 20 }],
    cruise: 1,
    startSpeed: 1,
    endSpeed: 1,
  });
  assert.ok(planned.success);
  return AutoMovieEngineMotionCycle.prepareFromDistance({
    name: "walk",
    profile: planned.plan.profile!,
    strides: [{ speed: 1, length }],
  });
}

const CYCLE: IAutoMovieMotionCycle.IPlannedDistance = clock(1);

function stride(index: number, start: number, end: number): ILeggedStride<"walk"> {
  return {
    index,
    start,
    end,
    gait: "walk",
    lead: "left",
    cycle: CYCLE,
    base: index,
    span: 1,
    slots: [],
    settled: 0,
    speed: 1,
    departs: false,
  };
}

describe("prepareLeggedStrideDuring", () => {
  test("reads the last stride started, the first before any has, the last after all", () => {
    const strides = [stride(0, 0, 1), stride(1, 1, 2.5), stride(2, 2.5, 3)];
    const during = prepareLeggedStrideDuring(strides);
    for (const [t, index] of [
      [-1, 0],
      [0, 0],
      [0.999, 0],
      [1, 1],
      [2.4999, 1],
      [2.5, 2],
      [3, 2],
      [100, 2],
    ] as const)
      assert.equal(during(t), strides[index], `at ${t}`);
  });

  test("reads a lone stride at every time", () => {
    const strides = [stride(0, 2, Infinity)];
    const during = prepareLeggedStrideDuring(strides);
    for (const t of [-Infinity, 0, 2, 5, Infinity]) assert.equal(during(t), strides[0]);
  });
});
