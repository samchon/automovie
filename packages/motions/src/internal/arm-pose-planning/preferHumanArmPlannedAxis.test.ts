import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preferHumanArmPlannedAxis } from "./preferHumanArmPlannedAxis";

describe("preferHumanArmPlannedAxis", () => {
  test("prefers a range's start, never its end", () => {
    assert.equal(preferHumanArmPlannedAxis({ from: 30, to: -10, resolution: 1, unit: "deg" }), 30);
  });

  test("prefers a discrete axis's first value over later ones", () => {
    assert.equal(preferHumanArmPlannedAxis({ values: [-5, 0, 40], unit: "deg" }), -5);
  });
});
