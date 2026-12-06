import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { toward } from "./toward";

describe("toward", () => {
  test("takes the named turn's nearest whole-turn equivalent", () => {
    for (const [current, named, expected] of [
      [0, 90, 90],
      [0, -90, -90],
      [350, 0, 360],
      [-350, 0, -360],
      [90, 180, 180],
      [-90, 180, -180],
      [270, -90, 270],
    ] as const)
      for (const via of ["left", "right"] as const)
        assert.equal(toward(current, named, via), expected, `${current} → ${named}`);
  });

  test("goes over the named side when the named turn lies half a turn away", () => {
    assert.equal(toward(0, 180, "left"), 180);
    assert.equal(toward(0, 180, "right"), -180);
    assert.equal(toward(90, -90, "left"), 270);
    assert.equal(toward(90, -90, "right"), -90);
  });
});
