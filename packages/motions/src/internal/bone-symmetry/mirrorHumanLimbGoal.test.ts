import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";

describe("mirrorHumanLimbGoal", () => {
  // VRM 1.0 axes: +X is the body's left, so the mirror plane is x = 0.
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0.3, y: 1.2, z: 0.4 },
    bend: { x: 0.5, y: -0.2, z: 0.1 },
    contact: { x: -0.1, y: 0, z: 0.02 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    on: "leftUpperArm",
    reach: "exact",
  };

  test("reflects every point and direction across the body's midline and moves a bone to the other side", () => {
    const mirrored: IAutoMovieHumanLimbGoal = mirrorHumanLimbGoal(goal);
    assert.deepEqual(mirrored.point, { x: -0.3, y: 1.2, z: 0.4 });
    assert.deepEqual(mirrored.bend, { x: -0.5, y: -0.2, z: 0.1 });
    assert.deepEqual(mirrored.contact, { x: 0.1, y: 0, z: 0.02 });
    assert.equal(mirrored.on, "rightUpperArm");
    assert.equal(mirrored.reach, "exact");
  });

  test("returns the goal when mirrored twice", () => {
    const twice: IAutoMovieHumanLimbGoal = mirrorHumanLimbGoal(mirrorHumanLimbGoal(goal));
    assert.deepEqual(twice.point, goal.point);
    assert.deepEqual(twice.bend, goal.bend);
    assert.deepEqual(twice.contact, goal.contact);
    assert.equal(twice.on, goal.on);
    for (const axis of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(twice.rotation![axis] - goal.rotation![axis]) < 1e-12);
  });

  test("adds no member the goal leaves out", () => {
    const bare: IAutoMovieHumanLimbGoal = mirrorHumanLimbGoal({ point: goal.point, bend: goal.bend });
    assert.deepEqual(Object.keys(bare).sort(), ["bend", "point"]);
  });
});
