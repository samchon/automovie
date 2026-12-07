import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { captureRefusal } from "../test/motions/captureRefusal";
import { motionActionContext } from "../test/motions/motionActionContext";
import { motionHumanBody } from "../test/human/motionHumanBody";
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
