import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { HORSE_STANCE } from "../quadruped-anatomy/HORSE_STANCE";
import { calledQuadrupedChange } from "./calledQuadrupedChange";

function gait(low: number, high: number, change?: IAutoMovieGaitTable.IChange): AutoMovieArchetypeQuadrupedGait.IGait {
  return {
    rows: [
      { speed: low, stride: 1, deviation: 0, stance: 0.5 },
      { speed: high, stride: 1, deviation: 0, stance: 0.5 },
    ],
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
    bob: 0,
    nod: { range: 0, timing: "support" },
    fold: { fore: 0, hind: 0 },
    lift: { fore: 0, hind: 0 },
    ...(change === undefined ? {} : { change }),
  };
}

function species(change: IAutoMovieGaitTable.IChange, hysteresis: number): AutoMovieArchetypeQuadruped.ISpecies {
  return {
    archetype: "analytic",
    stance: HORSE_STANCE,
    foot: "hoof",
    nodding: [],
    table: {
      limbs: [],
      order: ["walk", "trot"],
      gaits: { walk: gait(0.5, 3), trot: gait(1, 4, change) },
      reference: 1,
      scaling: "absolute",
      hysteresis,
      follow: { fore: 0, hind: 0 },
    },
  };
}

const DIMENSIONS: { withersHeight: number; mass: number } = { withersHeight: 1, mass: 100 };

describe("calledQuadrupedChange", (): void => {
  test("gives a stated speed boundary to the faster gait from either side", (): void => {
    const s: AutoMovieArchetypeQuadruped.ISpecies = species({ type: "speed", speed: 2 }, 0);
    for (const from of ["walk", "trot"] as const) {
      assert.equal(calledQuadrupedChange(s, 2, from, DIMENSIONS, 1), "trot", from);
      assert.equal(calledQuadrupedChange(s, 1.875, from, DIMENSIONS, 1), "walk", from);
    }
  });

  test("keeps a strict upward boundary for the other rules", (): void => {
    // The mass rule at the reference mass changes at its stated speed, 2.
    const s: AutoMovieArchetypeQuadruped.ISpecies = species({ type: "mass", speed: 2, mass: 100, exponent: 1 }, 0);
    assert.equal(calledQuadrupedChange(s, 2, "walk", DIMENSIONS, 1), "walk");
    assert.equal(calledQuadrupedChange(s, 2.125, "walk", DIMENSIONS, 1), "trot");
  });

  test("holds the current gait within the hysteresis on either side", (): void => {
    const s: AutoMovieArchetypeQuadruped.ISpecies = species({ type: "speed", speed: 2 }, 0.5);
    assert.equal(calledQuadrupedChange(s, 2.25, "walk", DIMENSIONS, 1), "walk");
    assert.equal(calledQuadrupedChange(s, 2.5, "walk", DIMENSIONS, 1), "trot");
    assert.equal(calledQuadrupedChange(s, 1.75, "trot", DIMENSIONS, 1), "trot");
    assert.equal(calledQuadrupedChange(s, 1.25, "trot", DIMENSIONS, 1), "walk");
  });
});
