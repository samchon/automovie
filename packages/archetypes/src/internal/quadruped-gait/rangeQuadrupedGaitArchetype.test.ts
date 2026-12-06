import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { rangeQuadrupedGaitArchetype } from "./rangeQuadrupedGaitArchetype";

const WALK: AutoMovieArchetypeQuadrupedGait.IGait = {
  rows: [
    { speed: 0.5, stride: 1, deviation: 0, stance: 0.5 },
    { speed: 1, stride: 1, deviation: 0, stance: 0.5 },
    { speed: 1.5, stride: 1, deviation: 0, stance: 0.5 },
  ],
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  bob: 0,
  nod: { range: 0, timing: "support" },
  fold: { fore: 0, hind: 0 },
  lift: { fore: 0, hind: 0 },
};

function source(scaling?: "absolute"): AutoMovieArchetypeQuadrupedGait.ClockSource {
  return {
    archetype: "analytic",
    table: {
      limbs: [],
      order: ["walk"],
      gaits: { walk: WALK },
      reference: 1,
      hysteresis: 0,
      follow: { fore: 0, hind: 0 },
      ...(scaling === undefined ? {} : { scaling }),
    },
  };
}

describe("rangeQuadrupedGaitArchetype", (): void => {
  test("spans the slowest and fastest rows at the reference height", (): void => {
    assert.deepEqual(rangeQuadrupedGaitArchetype(source(), "walk"), {
      minimum: 0.5,
      maximum: 1.5,
    });
  });

  test("scales both ends by the square root of the height ratio", (): void => {
    assert.deepEqual(rangeQuadrupedGaitArchetype(source(), "walk", 4), {
      minimum: 1,
      maximum: 3,
    });
    assert.deepEqual(rangeQuadrupedGaitArchetype(source("absolute"), "walk", 4), {
      minimum: 0.5,
      maximum: 1.5,
    });
  });
});
