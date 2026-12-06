import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildMotionTrajectoryLegs } from "./timing/buildMotionTrajectoryLegs";
import { pathFromPlan } from "./pathFromPlan";

const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 4 }, { kind: "turn", radius: 2, angle: 90 }, { kind: "straight", length: 3 }],
  cruise: 2,
  acceleration: 1,
  deceleration: 1,
};
const plan: IAutoMovieMotionTrajectory.IPlan = buildMotionTrajectoryLegs(trajectory);
const placed = (distance: number) => plan.at(plan.when(distance)).placement.translation;

describe("pathFromPlan", () => {
  const path = pathFromPlan(plan);

  test("reads the plan's route as an open path of the plan's length", () => {
    assert.equal(path.length, plan.length);
    assert.equal(path.closed, false);
    const point = path.at(5).point;
    const expected = placed(5);
    assert.ok(Math.abs(point.x - expected.x) + Math.abs(point.z - expected.z) < 1e-12);
  });

  test("finds its own samples as nearest places", () => {
    for (const distance of [1, 3.5, plan.length - 0.5]) {
      const found = path.nearest(path.at(distance).point);
      assert.ok(Math.abs(found.distance - distance) < 1e-6);
    }
  });
});
