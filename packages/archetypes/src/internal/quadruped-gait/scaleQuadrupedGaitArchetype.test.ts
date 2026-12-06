import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { scaleQuadrupedGaitArchetype } from "./scaleQuadrupedGaitArchetype";

function source(scaling?: "absolute"): AutoMovieArchetypeQuadrupedGait.ClockSource {
  return {
    archetype: "analytic",
    table: {
      limbs: [],
      order: [],
      gaits: {},
      reference: 1.5,
      hysteresis: 0,
      follow: { fore: 0, hind: 0 },
      ...(scaling === undefined ? {} : { scaling }),
    },
  };
}

describe("scaleQuadrupedGaitArchetype", (): void => {
  test("scales by the square root of the height ratio, keeping the Froude number", (): void => {
    assert.equal(scaleQuadrupedGaitArchetype(source(), 6), 2);
    assert.equal(scaleQuadrupedGaitArchetype(source(), 1.5), 1);
    assert.equal(scaleQuadrupedGaitArchetype(source(), 0.375), 0.5);
  });

  test("keeps an absolute table's clocks unscaled at any height", (): void => {
    for (const withers of [0.375, 1.5, 6])
      assert.equal(scaleQuadrupedGaitArchetype(source("absolute"), withers), 1);
  });
});
