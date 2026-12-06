import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHeldPhoneRefusal } from "./prepareHeldPhoneRefusal";

describe("prepareHeldPhoneRefusal", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});

  test("refuses a phone that cannot reach the ear, at the second it fails", () => {
    const refusal = prepareHeldPhoneRefusal(context, "left", "phone")(
      1.23456,
      "the case meets the cheek",
      0.004,
    );
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "reach");
    assert.equal(refusal.performer, context.subject);
    assert.equal(refusal.act, "handToFace");
    assert.equal(refusal.axis, "region");
    assert.equal(refusal.value, 0.004);
    assert.equal(refusal.reason, "the case meets the cheek at 1.235 s");
    assert.equal(
      refusal.fix,
      "pick up phone with its screen facing the ear in the left hand, or choose a grip and hand that let the case and arm clear the head",
    );
  });

  test("refuses with no value where none is measured", () => {
    assert.equal(
      prepareHeldPhoneRefusal(context, "right", "phone")(0, "no grip", null).value,
      null,
    );
  });
});
