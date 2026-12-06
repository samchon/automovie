import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { prepareTowardThighs } from "./prepareTowardThighs";

describe("prepareTowardThighs", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});

  test("leaves the posture itself before the hands start toward the thighs", () => {
    const toward = prepareTowardThighs(body, ["left", "right"]);
    assert.equal(toward(posture, 0), posture);
    assert.equal(toward(posture, -0.5), posture);
  });

  test("leaves the posture itself when no hand rests on a thigh", () => {
    assert.equal(prepareTowardThighs(body, [])(posture, 1), posture);
  });
});
