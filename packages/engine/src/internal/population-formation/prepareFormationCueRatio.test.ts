import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFormationCueRatio } from "./prepareFormationCueRatio";

describe("prepareFormationCueRatio", () => {
  test("holds zero before the cue and one after it", () => {
    const ratio = prepareFormationCueRatio({ start: 2, end: 6, easing: "linear" });
    assert.equal(ratio(-1), 0);
    assert.equal(ratio(2), 0);
    assert.equal(ratio(6), 1);
    assert.equal(ratio(9), 1);
  });

  test("eases the elapsed share of the cue", () => {
    // A quarter of the way through a 4 s cue is 1 s past its start.
    assert.equal(prepareFormationCueRatio({ start: 2, end: 6, easing: "linear" })(3), 0.25);
    assert.equal(prepareFormationCueRatio({ start: 2, end: 6, easing: "easeIn" })(3), 0.0625);
    assert.equal(prepareFormationCueRatio({ start: 2, end: 6, easing: "easeOut" })(3), 0.4375);
    assert.equal(prepareFormationCueRatio({ start: 2, end: 6, easing: "step" })(5.999), 0);
  });
});
