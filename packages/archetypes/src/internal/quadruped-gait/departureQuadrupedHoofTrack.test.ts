import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { planArchetypeTrajectoryLegs } from "../trajectory/planArchetypeTrajectoryLegs";
import { departureQuadrupedHoofTrack } from "./departureQuadrupedHoofTrack";

const STANDING: AutoMovieArchetypeTrajectory.IPlan = planArchetypeTrajectoryLegs("horse", {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 12 }],
  cruise: 3,
  acceleration: 1,
  startFromStanding: true,
  endSpeed: 3,
});

const RUNNING: AutoMovieArchetypeTrajectory.IPlan = planArchetypeTrajectoryLegs("horse", {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 12 }],
  cruise: 3,
  startSpeed: 3,
  endSpeed: 3,
});

describe("departureQuadrupedHoofTrack", (): void => {
  test("holds no departure unless one is asked for", (): void => {
    assert.equal(departureQuadrupedHoofTrack(RUNNING, undefined, "horse"), undefined);
  });

  test("holds the standing start's state", (): void => {
    assert.deepEqual(departureQuadrupedHoofTrack(STANDING, true, "horse"), STANDING.at(0));
  });

  test("refuses a standing departure from a moving start", (): void => {
    assert.throws(
      (): AutoMovieArchetypeTrajectory.IState | undefined => departureQuadrupedHoofTrack(RUNNING, true, "horse"),
      { name: "AutoMovieArchetypeRefusal", kind: "parameter", archetype: "horse", axis: "startFromStanding", value: true },
    );
  });
});
