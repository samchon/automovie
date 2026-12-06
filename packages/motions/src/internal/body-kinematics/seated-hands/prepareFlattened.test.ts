import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { prepareSeatedFlatHand } from "../../seated-placement/prepareSeatedFlatHand";
import { prepareFlattened } from "./prepareFlattened";

describe("prepareFlattened", async () => {
  const body = await humanFixtureBody("m-average");
  const quiet = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});

  test("leaves the posture as it is with no placed hand", () => {
    assert.equal(prepareFlattened(body, [])(quiet, 1), quiet);
  });

  test("flattens each placed hand in the order of its sides", () => {
    const left = prepareSeatedFlatHand(body, "left");
    const right = prepareSeatedFlatHand(body, "right");
    for (const ratio of [0, 0.5, 1])
      assert.deepEqual(
        prepareFlattened(body, ["left", "right"])(quiet, ratio),
        right(left(quiet, ratio), ratio),
      );
    assert.deepEqual(
      prepareFlattened(body, ["right"])(quiet, 1),
      right(quiet, 1),
    );
  });
});
