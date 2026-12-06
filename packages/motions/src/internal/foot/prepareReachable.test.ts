import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReachable } from "./prepareReachable";

const context = motionActionContext(motionHumanBody("m-average"), {});
const hip = preparePoseBones(context.body)(context.entry.pose)[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
const leg: number = AutoMovieEngineVector3.distance(
  context.body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!,
  context.body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
);
const reachable = prepareReachable(context, "left");

test("admits an ankle within the resting leg's length of the entry hip", () => {
  reachable({ ...hip, y: hip.y - leg });
});

test("refuses an ankle beyond it as reach on the target, with the leg's length as the range", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => reachable({ ...hip, y: hip.y - leg * 1.01 }));
  assert.equal(refusal?.axis, "target");
  assert.deepEqual(refusal?.feasible, { kind: "range", minimum: 0, maximum: leg, unit: "metres" });
});
