import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { cribBedConstruction } from "./cribBedConstruction";

const INCH: number = AutoMovieArchetypeUnits.INCH;

describe("cribBedConstruction", (): void => {
  test("builds a crib at the fixed interior and mass", (): void => {
    const crib = cribBedConstruction({ mass: 30, width: 28 * INCH, length: 52 * INCH }, 7);
    assert.equal(crib.properties.mass, 30);
    const surface = crib.affordance("surface");
    assert.equal(surface.width, 28 * INCH);
    assert.equal(surface.depth, 52 * INCH);
  });

  test("refuses an interior wider than 28 5/8 in (16 CFR 1508.3)", (): void => {
    assert.throws(
      () => cribBedConstruction({ width: 29 * INCH }, 7),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === "width",
    );
  });
});
