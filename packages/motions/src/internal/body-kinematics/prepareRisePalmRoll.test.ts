import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareRisePalmRoll } from "./prepareRisePalmRoll";

describe("prepareRisePalmRoll", async () => {
  const body = await humanFixtureBody("m-average");
  const standing = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});

  test("leaves the posture itself with no loaded palm", () => {
    assert.equal(prepareRisePalmRoll(body, standing, [])(standing, 1), standing);
  });

  test("rolls no palm whose forearm stays clear of the trunk at the peak", () => {
    // Standing, the hanging forearms lie beside the trunk, not in it.
    assert.equal(prepareRisePalmRoll(body, standing, ["left", "right"])(standing, 1), standing);
  });

  test("leaves the posture itself before the roll starts", () => {
    const roll = prepareRisePalmRoll(body, standing, ["left"]);
    assert.equal(roll(standing, 0), standing);
  });
});
