import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { swivelReadingInterval } from "./swivelReadingInterval";

describe("swivelReadingInterval", () => {
  test("reads the flexion and twist intervals as declared", () => {
    const constraint = { flexion: { min: -10, max: 140 }, abduction: { min: -20, max: 20 }, twist: null };
    assert.equal(swivelReadingInterval(constraint, "flexion"), constraint.flexion);
    assert.equal(swivelReadingInterval(constraint, "twist"), null);
  });

  test("reads an unflexed abduction interval as declared", () => {
    assert.deepEqual(swivelReadingInterval({ flexion: null, abduction: { min: -20, max: 20 }, twist: null }, "abduction"), { min: -20, max: 20 });
  });

  test("widens the abduction interval to its fully flexed maximum", () => {
    // At the declared flexion the raise is complete: the maximum becomes the flexed one.
    const constraint = { flexion: null, abduction: { min: -20, max: 20 }, twist: null, abductionFlexed: { flexion: 90, max: 60 } };
    assert.deepEqual(swivelReadingInterval(constraint, "abduction"), { min: -20, max: 60 });
  });
});
