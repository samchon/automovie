import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centreAuthoredHumanBalance } from "./centreAuthoredHumanBalance";
import { prepareAuthoredHumanBalanceCentre } from "./prepareAuthoredHumanBalanceCentre";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";

describe("prepareAuthoredHumanBalanceCentre", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const posture = context.entry.posture;
  const read = prepareAuthoredHumanBalanceRead(context)(posture);

  test("centres the posture's authored read, at rest or moving", () => {
    const centre = prepareAuthoredHumanBalanceCentre(context);
    assert.deepEqual(centre({ posture }), centreAuthoredHumanBalance(read, undefined));
    const velocity = { x: 0, y: 0, z: 0.6 };
    assert.deepEqual(centre({ posture, velocity }), centreAuthoredHumanBalance(read, velocity));
  });
});
