import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareHumanAidWalkSteps } from "./prepareHumanAidWalkSteps";

describe("prepareHumanAidWalkSteps", () => {
  test("splits walker stations into exact thirds and conserves total duration on cane stations", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});

    const walkerSteps = prepareHumanAidWalkSteps(ctx, true)(0, 1.8);
    assert.ok(nclose(walkerSteps.settle, 0.6, 1e-12));
    assert.ok(nclose(walkerSteps.lead, 0.6, 1e-12));
    assert.ok(nclose(walkerSteps.trail, 0.6, 1e-12));

    const caneSteps = prepareHumanAidWalkSteps(ctx, false)(0, 2.0);
    assert.ok(caneSteps.settle >= 0 && caneSteps.settle < 2.0);
    const half = (2.0 - caneSteps.settle) / 2;
    assert.ok(caneSteps.lead >= 0.5 * half && caneSteps.lead <= 1.5 * half);
    assert.ok(
      nclose(caneSteps.settle + caneSteps.lead + caneSteps.trail, 2.0, 1e-12),
    );
  });
});
