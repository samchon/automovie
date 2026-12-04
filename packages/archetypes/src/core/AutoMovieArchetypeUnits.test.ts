import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeUnits as Units } from "../index";

describe("Archetype units", (): void => {
  test("converts imperial lengths to metres", (): void => {
    assert.equal(Units.INCH, 0.0254);
    assert.ok(Math.abs(Units.FOOT - 0.3048) <= 1e-16);
  });

  test("adds both sidewalls to the converted rim diameter", (): void => {
    // A 15-inch rim is 0.381 m. A 185/60 tyre adds two 0.111 m sidewalls.
    assert.ok(Math.abs(Units.tyre(185, 60, 15) - 0.603) <= 1e-15);
  });
});
