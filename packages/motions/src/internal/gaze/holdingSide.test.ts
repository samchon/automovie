import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { holdingSide } from "./holdingSide";

describe("holdingSide", () => {
  const body = motionHumanBody("m-average");
  const context = motionActionContext(body, {}, { holds: { left: "cup", right: "phone" } });

  test("names the hand that holds the prop as the action begins", () => {
    assert.equal(holdingSide(context, "cup"), "left");
    assert.equal(holdingSide(context, "phone"), "right");
  });

  test("refuses a prop no hand holds as an affordance on the effector's prop", () => {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => holdingSide(context, "book"));
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "effector.prop");
    assert.equal(refusal?.value, "book");
  });
});
