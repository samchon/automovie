import { assert, test } from "../../../../../test/src/support/unit";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../test/src/support/human/motionHumanBody";
import { entryFootPoint } from "./entryFootPoint";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("reads the entry posture's foot sites: left on +X, the ball ahead of the sole", () => {
  const leftBall = entryFootPoint(context, "left", "ball");
  const rightBall = entryFootPoint(context, "right", "ball");
  assert.ok(leftBall.x > 0 && rightBall.x < 0);
  assert.ok(leftBall.z > entryFootPoint(context, "left", "sole").z);
});
