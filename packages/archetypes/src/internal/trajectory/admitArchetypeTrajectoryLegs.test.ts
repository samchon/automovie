import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitArchetypeTrajectoryLegs } from "./admitArchetypeTrajectoryLegs";

test("passes a planned result's plan through", (): void => {
  const result = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 8 }],
    cruise: 2,
    startSpeed: 2,
    endSpeed: 2,
  });
  assert.ok(result.success);
  assert.equal(admitArchetypeTrajectoryLegs("cart", result), result.plan);
});

test("refuses a failed result under the archetype's name, its engine range read as a parameter range", (): void => {
  const failure: IAutoMovieMotionTrajectory.IResult = {
    success: false,
    axis: "trajectory.legs[1].radius",
    value: 0.5,
    feasible: { type: "range", minimum: 2, maximum: null, unit: "m" },
    reason: "the turn is tighter than the path allows",
    fix: "widen the turn",
  };
  assert.throws(() => admitArchetypeTrajectoryLegs("cart", failure), {
    name: "AutoMovieArchetypeRefusal",
    kind: "parameter",
    archetype: "cart",
    axis: "trajectory.legs[1].radius",
    value: 0.5,
    feasible: { kind: "range", minimum: 2, maximum: null, unit: "m" },
    reason: "the turn is tighter than the path allows",
    fix: "widen the turn",
  });
  assert.throws(() => admitArchetypeTrajectoryLegs("cart", { ...failure, feasible: null }), { axis: "trajectory.legs[1].radius", feasible: null });
});
