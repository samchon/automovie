import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { gurneyBedConstruction } from "./gurneyBedConstruction";

const INCH: number = AutoMovieArchetypeUnits.INCH;

describe("gurneyBedConstruction", (): void => {
  test("builds the Prime stretcher's 26 in by 75.25 in surface at the fixed mass", (): void => {
    const gurney = gurneyBedConstruction({ mass: 90 }, 7);
    assert.equal(gurney.properties.mass, 90);
    const surface = gurney.affordance("surface");
    assert.equal(surface.width, 26 * INCH);
    assert.equal(surface.depth, 75.25 * INCH);
  });

  test("draws the same litter height for the same seed", (): void => {
    assert.deepEqual(gurneyBedConstruction({}, 3).parts, gurneyBedConstruction({}, 3).parts);
  });
});
