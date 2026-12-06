import { AutoMovieEngineRomTolerance } from "../../../rom/AutoMovieEngineRomTolerance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHeld } from "./prepareHeld";

describe("prepareHeld", () => {
  test("holds only a zero reading on an unconstrained axis", () => {
    const held = prepareHeld(null);
    assert.equal(held(0), true);
    assert.equal(held(1e-9), true);
    assert.equal(held(-1e-9), true);
    assert.equal(held(2e-9), false);
  });

  test("holds a reading strictly inside the range by the ROM tolerance", () => {
    const held = prepareHeld({ min: -10, max: 30 });
    const tolerance = AutoMovieEngineRomTolerance;
    assert.equal(held(0), true);
    assert.equal(held(-10 + tolerance), true);
    assert.equal(held(30 - tolerance), true);
    assert.equal(held(-10), false);
    assert.equal(held(30), false);
  });
});
