import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { phaseQuadrupedGaitArchetype } from "./phaseQuadrupedGaitArchetype";

const PHASES: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 1 / 4,
  leftHind: 1 / 2,
  rightHind: 3 / 4,
};

const GAIT: AutoMovieArchetypeQuadrupedGait.IGait = {
  rows: [{ speed: 1, stride: 1, deviation: 0, stance: 1 / 2 }],
  phases: PHASES,
  bob: 0,
  nod: { range: 0, timing: "lead" },
  fold: { fore: 0, hind: 0 },
  lift: { fore: 0, hind: 0 },
};

/** A table whose canter and walk share the same declared touchdowns. */
const SOURCE: AutoMovieArchetypeQuadrupedGait.ClockSource = {
  archetype: "analytic gait",
  table: {
    limbs: AutoMovieArchetypeQuadrupedGait.LIMBS,
    order: ["walk", "canter"],
    reference: 1,
    hysteresis: 0,
    follow: { fore: 0, hind: 0 },
    gaits: { walk: GAIT, canter: GAIT },
  },
};

describe("phaseQuadrupedGaitArchetype", (): void => {
  test("reads the declared touchdown on the left lead", (): void => {
    for (const limb of Object.keys(PHASES) as AutoMovieArchetypeQuadrupedBody.Limb[])
      assert.equal(
        phaseQuadrupedGaitArchetype(SOURCE, { gait: "canter", lead: "left" }, limb),
        PHASES[limb],
      );
  });

  test("mirrors the right lead and restarts its clock at the left fore", (): void => {
    // Each foot takes its mirror's offset, less the right fore's 1/4, modulo 1.
    for (const [limb, phase] of [
      ["leftFore", 0],
      ["rightFore", 3 / 4],
      ["leftHind", 1 / 2],
      ["rightHind", 1 / 4],
    ] as const)
      assert.equal(
        phaseQuadrupedGaitArchetype(SOURCE, { gait: "canter", lead: "right" }, limb),
        phase,
      );
  });

  test("ignores the lead of an unleaded gait", (): void => {
    assert.equal(
      phaseQuadrupedGaitArchetype(SOURCE, { gait: "walk", lead: "right" }, "rightFore"),
      PHASES.rightFore,
    );
  });
});
