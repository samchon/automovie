import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { HORSE_STANCE } from "../quadruped-anatomy/HORSE_STANCE";
import { pointQuadrupedChange } from "./pointQuadrupedChange";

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

function species(change: IAutoMovieGaitTable.IChange): AutoMovieArchetypeQuadruped.ISpecies {
  return {
    archetype: "analytic",
    stance: HORSE_STANCE,
    foot: "hoof",
    nodding: [],
    table: {
      limbs: [],
      order: ["walk", "trot"],
      gaits: { walk: gait(1, 3), trot: gait(2, 4, change) },
      reference: 1,
      hysteresis: 0,
      follow: { fore: 0, hind: 0 },
    },
  };
}

describe("pointQuadrupedChange", (): void => {
  test("takes a Froude rule's speed on the hip's leg length", (): void => {
    // v = sqrt(Fr g h) with Fr = 1/2 and h = 2/g gives 1.
    assert.ok(
      Math.abs(
        pointQuadrupedChange(species({ type: "froude", froude: 0.5 }), "walk", "trot", { withersHeight: 1 }, 2 / 9.80665) - 1,
      ) < 1e-15,
    );
  });

  test("scales a mass rule's speed by the mass ratio's power", (): void => {
    // 2 * (400 / 100) ** 0.5.
    assert.equal(
      pointQuadrupedChange(species({ type: "mass", speed: 2, mass: 100, exponent: 0.5 }), "walk", "trot", { withersHeight: 1, mass: 400 }, 1),
      4,
    );
  });

  test("scales a stated speed by the withers' Froude similarity", (): void => {
    // 1.5 * sqrt(4 / 1).
    assert.equal(
      pointQuadrupedChange(species({ type: "speed", speed: 1.5 }), "walk", "trot", { withersHeight: 4 }, 1),
      3,
    );
  });

  test("takes an overlap rule at the middle of the shared speed range", (): void => {
    // [1, 3] and [2, 4] share [2, 3].
    assert.equal(
      pointQuadrupedChange(species({ type: "overlap" }), "walk", "trot", { withersHeight: 1 }, 1),
      2.5,
    );
  });
});
