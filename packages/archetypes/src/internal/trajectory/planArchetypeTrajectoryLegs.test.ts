import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { planArchetypeTrajectoryLegs } from "./planArchetypeTrajectoryLegs";

// 12 m straight at an even 3 m/s.
const TRAJECTORY: AutoMovieArchetypeTrajectory.ITrajectory = {
  start: { x: 1, z: 2, heading: 0 },
  legs: [{ kind: "straight", length: 12 }],
  cruise: 3,
  startSpeed: 3,
  endSpeed: 3,
};

test("plans the legs and keeps the trajectory it was given", (): void => {
  const plan = planArchetypeTrajectoryLegs("cart", TRAJECTORY);
  assert.equal(plan.trajectory, TRAJECTORY);
  assert.ok(Math.abs(plan.length - 12) <= 1e-12, `${plan.length}`);
  assert.ok(Math.abs(plan.end - 4) <= 1e-12, `${plan.end}`);
});

test("refuses a path the planner cannot drive under the archetype's name", (): void => {
  assert.throws(() => planArchetypeTrajectoryLegs("cart", { ...TRAJECTORY, legs: [{ kind: "straight", length: -1 }] }), {
    name: "AutoMovieArchetypeRefusal",
    kind: "parameter",
    archetype: "cart",
    axis: "trajectory.legs[0]",
    value: -1,
  });
});
