import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { ofQuadrupedGaitArchetype } from "./ofQuadrupedGaitArchetype";

const WALK: AutoMovieArchetypeQuadrupedGait.IGait = {
  rows: [{ speed: 1, stride: 1, deviation: 0, stance: 0.5 }],
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  bob: 0,
  nod: { range: 0, timing: "support" },
  fold: { fore: 0, hind: 0 },
  lift: { fore: 0, hind: 0 },
};

const SOURCE: AutoMovieArchetypeQuadrupedGait.ClockSource = {
  archetype: "goat",
  table: {
    limbs: [],
    order: ["walk"],
    gaits: { walk: WALK },
    reference: 1,
    hysteresis: 0,
    follow: { fore: 0, hind: 0 },
  },
};

describe("ofQuadrupedGaitArchetype", (): void => {
  test("selects the declared gait's own table", (): void => {
    assert.equal(ofQuadrupedGaitArchetype(SOURCE, "walk"), WALK);
  });

  test("refuses an undeclared gait with the species' gaits as alternatives", (): void => {
    assert.throws(
      (): AutoMovieArchetypeQuadrupedGait.IGait => ofQuadrupedGaitArchetype(SOURCE, "gallop"),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.archetype === "goat" &&
        error.axis === "gait" &&
        error.value === "gallop" &&
        error.feasible?.kind === "alternatives" &&
        error.feasible.values.length === 1 &&
        error.feasible.values[0] === "walk",
    );
  });
});
