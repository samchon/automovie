import assert from "node:assert/strict";
import { test } from "vitest";
import { motionActionContext } from "../test/motions/motionActionContext";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { entryFootPoint } from "./entryFootPoint";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("reads the entry posture's foot sites: left on +X, the ball ahead of the sole", () => {
  const leftBall = entryFootPoint(context, "left", "ball");
  const rightBall = entryFootPoint(context, "right", "ball");
  assert.ok(leftBall.x > 0 && rightBall.x < 0);
  assert.ok(leftBall.z > entryFootPoint(context, "left", "sole").z);
});
