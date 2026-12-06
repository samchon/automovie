import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBlendJoints } from "./prepareBlendJoints";

const posture = { joints: { leftIndexProximal: [10, 0, 0], head: [5, 5, 5] } } as unknown as IAutoMovieMotionHumanPosture;
const blend = prepareBlendJoints({ leftIndexProximal: [50, 10, 0], leftThumbProximal: [20, 0, -10] } as never);

test("moves only the shape's joints the weight's share of the way to it, from rest when unset", () => {
  assert.deepEqual(blend(posture, 0.5), { leftIndexProximal: [30, 5, 0], leftThumbProximal: [10, 0, -5] });
});

test("keeps the joints at weight 0 and reaches the shape at 1", () => {
  assert.deepEqual(blend(posture, 0).leftIndexProximal, [10, 0, 0]);
  assert.deepEqual(blend(posture, 1), { leftIndexProximal: [50, 10, 0], leftThumbProximal: [20, 0, -10] });
});
