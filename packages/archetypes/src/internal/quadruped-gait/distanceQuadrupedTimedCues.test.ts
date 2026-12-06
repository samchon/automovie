import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { planArchetypeTrajectoryLegs } from "../trajectory/planArchetypeTrajectoryLegs";
import { distanceQuadrupedTimedCues } from "./distanceQuadrupedTimedCues";

// 12 m straight at an even 3 m/s, four seconds long.
const PLAN: AutoMovieArchetypeTrajectory.IPlan = planArchetypeTrajectoryLegs("horse", {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 12 }],
  cruise: 3,
  startSpeed: 3,
  endSpeed: 3,
});

describe("distanceQuadrupedTimedCues", (): void => {
  test("reads the distance travelled by a second inside the plan", (): void => {
    assert.ok(Math.abs(distanceQuadrupedTimedCues(PLAN, 2) - 6) < 1e-9);
  });

  test("clamps seconds outside the plan to its ends", (): void => {
    assert.equal(distanceQuadrupedTimedCues(PLAN, -1), 0);
    assert.equal(distanceQuadrupedTimedCues(PLAN, 10), PLAN.length);
  });
});
