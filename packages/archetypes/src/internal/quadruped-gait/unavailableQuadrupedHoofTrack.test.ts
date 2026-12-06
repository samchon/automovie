import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { planArchetypeTrajectoryLegs } from "../trajectory/planArchetypeTrajectoryLegs";
import type { QuadrupedHoofTrackAim } from "./QuadrupedHoofTrackAim";
import type { QuadrupedHoofTrackTarget } from "./QuadrupedHoofTrackTarget";
import { unavailableQuadrupedHoofTrack } from "./unavailableQuadrupedHoofTrack";

describe("unavailableQuadrupedHoofTrack", (): void => {
  test("throws the kept refusal at every read", (): void => {
    const refusal: AutoMovieArchetypeRefusal = new AutoMovieArchetypeRefusal({
      kind: "site",
      archetype: "horse",
      axis: "footing",
      value: 3,
      reason: "no plane covers the foothold",
      fix: "author a plane there",
    });
    const plan: AutoMovieArchetypeTrajectory.IPlan = planArchetypeTrajectoryLegs("horse", {
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 4 }],
      cruise: 2,
      startSpeed: 2,
      endSpeed: 2,
    });
    const target: QuadrupedHoofTrackTarget = unavailableQuadrupedHoofTrack(refusal);
    for (const [seconds, amount, share] of [[0, 0, undefined], [1, 0.5, 0.25]] as const)
      assert.throws(
        (): QuadrupedHoofTrackAim => target(plan.at(seconds), amount, share),
        (error: unknown): boolean => error === refusal,
      );
  });
});
