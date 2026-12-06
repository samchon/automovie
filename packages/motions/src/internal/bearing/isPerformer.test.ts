import { isPerformer } from "./isPerformer";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("admits a placed partner and declines any other subject", async () => {
  const body = await humanFixtureBody("m-average");
  const alone = motionActionContext(body, {});
  const posture = alone.entry.posture;
  const context = motionActionContext(body, {}, {
    partners: [{ subject: "b", body, plan: { end: 1, events: [], contacts: [], posture: () => posture } }],
  });
  assert.equal(isPerformer(context, "b"), true);
  assert.equal(isPerformer(context, "chair"), false);
  assert.equal(isPerformer(alone, "b"), false);
});
