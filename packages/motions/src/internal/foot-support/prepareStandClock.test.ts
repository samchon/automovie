import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { prepareStandClock } from "./prepareStandClock";

const context = motionActionContext(motionHumanBody("m-average"), {});
const stand = { from: { x: 0, y: 1, z: 0 }, middle: { x: 0, y: 1, z: 0 } } as IHumanStandSettle;
const clock = prepareStandClock(context, stand);

test("settles for the stock settle, or the whole hold when shorter", () => {
  assert.equal(clock(STAND_SETTLE + 1), STAND_SETTLE);
  assert.equal(clock(STAND_SETTLE / 2), STAND_SETTLE / 2);
});

test("refuses a hold of no length", () => {
  assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () => clock(0))?.axis, "hold");
});
