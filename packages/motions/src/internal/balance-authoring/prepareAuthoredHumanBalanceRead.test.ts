import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBalanceReadingPlacement } from "../balance-reading/prepareHumanBalanceReadingPlacement";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";

describe("prepareAuthoredHumanBalanceRead", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const standing = context.entry.posture;

  test("reads the posture's placed balance", () => {
    const read = prepareAuthoredHumanBalanceRead(context)(standing);
    assert.deepEqual(read.placed, prepareHumanBalanceReadingPlacement(body)(standing));
  });

  test("wraps the support base in a hull drawn from its own points", () => {
    const { placed, hull } = prepareAuthoredHumanBalanceRead(context)(standing);
    assert.ok(hull.length >= 3);
    assert.ok(hull.length <= placed.base.length);
    for (const corner of hull) assert.ok(placed.base.some((point) => point.x === corner.x && point.z === corner.z));
  });
});
