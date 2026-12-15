import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { HORSE_STANCE } from "../quadruped-anatomy/HORSE_STANCE";
import { shiftQuadrupedGaitChange } from "./shiftQuadrupedGaitChange";

function gait(phases: Record<AutoMovieArchetypeQuadrupedBody.Limb, number>): AutoMovieArchetypeQuadrupedGait.IGait {
  return {
    rows: [{ speed: 1, stride: 1, deviation: 0, stance: 0.5 }],
    phases,
    bob: 0,
    nod: { range: 0, timing: "support" },
    fold: { fore: 0, hind: 0 },
    lift: { fore: 0, hind: 0 },
  };
}

const SPECIES: AutoMovieArchetypeQuadruped.ISpecies = {
  archetype: "analytic",
  stance: HORSE_STANCE,
  foot: "hoof",
  nodding: [],
  table: {
    limbs: [],
    order: ["walk", "trot", "canter"],
    gaits: {
      walk: gait({ leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 }),
      trot: gait({ leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 }),
      canter: gait({ leftFore: 0, rightFore: 0.75, leftHind: 0.5, rightHind: 0.25 }),
    },
    reference: 1,
    hysteresis: 0,
    follow: { fore: 0, hind: 0 },
  },
};

describe("shiftQuadrupedGaitChange", (): void => {
  test("does not shift a steady stride, an unleaded lead change or a rein-back", (): void => {
    const timing: AutoMovieArchetypeQuadrupedGait.ITiming = { stride: 1, deviation: 0, duty: 0.5 };
    for (const [label, was, will] of [
      ["the same gait and lead", { gait: "walk", lead: "left" }, { gait: "walk", lead: "left" }],
      ["a lead change in an unleaded gait", { gait: "trot", lead: "left" }, { gait: "trot", lead: "right" }],
      ["a rein-back", { gait: "walk", lead: "left", reinBack: true }, { gait: "trot", lead: "left" }],
    ] as const)
      assert.equal(shiftQuadrupedGaitChange(SPECIES, was, will, timing, timing), 0, label);
  });

  test("keeps a change whose natural pattern already fits every swing", (): void => {
    // walk (duty 0.4) to trot (duty 0.7): the fores allow [-0.3, 0] and the
    // hinds [-0.05, 0.25], which share zero.
    assert.equal(
      shiftQuadrupedGaitChange(
        SPECIES,
        { gait: "walk", lead: "left" },
        { gait: "trot", lead: "left" },
        { stride: 1, deviation: 0, duty: 0.4 },
        { stride: 1, deviation: 0, duty: 0.7 },
      ),
      0,
    );
  });

  test("takes the shared bound nearest zero when zero is outside every interval", (): void => {
    // walk (0.6 both) to trot (fore 0.3, hind 0.4): the fores allow [0, 0.3]
    // and the hinds [0.25, 0.45], which share [0.25, 0.3].
    const shift: number = shiftQuadrupedGaitChange(
      SPECIES,
      { gait: "walk", lead: "left" },
      { gait: "trot", lead: "left" },
      { stride: 1, deviation: 0, duty: 0.6 },
      { stride: 1, deviation: 0, duty: 0.3, hindDuty: 0.4 },
    );
    assert.ok(Math.abs(shift - 0.25) < 1e-12, String(shift));
  });

  test("spreads an unfittable change evenly across the gap between the tightest bounds", (): void => {
    // walk (duty 0.6) to trot (duty 0.4): the fores allow [0, 0.2] and the
    // hinds [0.25, 0.45], so the shift is the middle of 0.2 and 0.25.
    const shift: number = shiftQuadrupedGaitChange(
      SPECIES,
      { gait: "walk", lead: "left" },
      { gait: "trot", lead: "left" },
      { stride: 1, deviation: 0, duty: 0.6 },
      { stride: 1, deviation: 0, duty: 0.4 },
    );
    assert.ok(Math.abs(shift - 0.225) < 1e-12, String(shift));
  });

  test("spreads a backward gap the same way", (): void => {
    // trot (duty 0.6) to walk (duty 0.6): the fores allow [0, 0] and the hinds
    // [-0.25, -0.25]; they do not meet, so the gap's middle -0.125 is taken.
    const shift: number = shiftQuadrupedGaitChange(
      SPECIES,
      { gait: "trot", lead: "left" },
      { gait: "walk", lead: "left" },
      { stride: 1, deviation: 0, duty: 0.6 },
      { stride: 1, deviation: 0, duty: 0.6 },
    );
    assert.ok(Math.abs(shift + 0.125) < 1e-12, String(shift));
  });
});
