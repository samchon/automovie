import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBalanceReadingPlacement } from "../balance-reading/prepareHumanBalanceReadingPlacement";
import { preparePlacedHumanBalanceCentre } from "./preparePlacedHumanBalanceCentre";

describe("preparePlacedHumanBalanceCentre", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("pairs the placed centre with its support base", () => {
    const posture = context.entry.posture;
    const placed = prepareHumanBalanceReadingPlacement(body)(posture);
    assert.deepEqual(preparePlacedHumanBalanceCentre(context)(posture), [placed.centre, placed.base]);
  });
});
