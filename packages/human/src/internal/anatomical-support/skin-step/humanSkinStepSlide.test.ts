import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkinStepSlide } from "./humanSkinStepSlide";

const TOLERANCE: number = 1e-12;

describe("humanSkinStepSlide", () => {
  test("steps from 0 at -1 to 1 at +1 through one half at 0", () => {
    assert.equal(humanSkinStepSlide(-1), 0);
    assert.equal(humanSkinStepSlide(-5), 0);
    assert.equal(humanSkinStepSlide(1), 1);
    assert.ok(Math.abs(humanSkinStepSlide(0) - 0.5) <= TOLERANCE);
  });

  test("is odd about the origin around one half", () => {
    for (const x of [0.1, 0.4, 0.75, 0.9])
      assert.ok(Math.abs(humanSkinStepSlide(-x) - (1 - humanSkinStepSlide(x))) <= TOLERANCE);
  });
});
