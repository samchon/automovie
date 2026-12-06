import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareApplyCoupling } from "./prepareApplyCoupling";
import { prepareCrankSliderTravel } from "./prepareCrankSliderTravel";

describe("prepareApplyCoupling", () => {
  test("applies a ratio with its offset", () => {
    assert.equal(prepareApplyCoupling({ type: "ratio", leader: "drive", ratio: -2, offset: 5 })(3), -1);
  });

  test("runs a crank slider from its dead angle, in degrees", () => {
    const apply = prepareApplyCoupling({ type: "crankSlider", leader: "drive", crank: 1, rod: 3, dead: 30 });
    assert.ok(Math.abs(apply(30)) <= 1e-12);
    assert.ok(Math.abs(apply(120) - prepareCrankSliderTravel(1, 3, 0)(Math.PI / 2)) <= 1e-12);
  });

  test("interpolates a table between its points", () => {
    const apply = prepareApplyCoupling({ type: "table", leader: "drive", points: [{ leader: 0, follower: 0 }, { leader: 10, follower: 20 }] });
    assert.equal(apply(5), 10);
  });
});
