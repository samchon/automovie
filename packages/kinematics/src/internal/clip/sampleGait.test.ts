import { nclose } from "@automovie/config";
import type { IAutoMovieGait } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sampleGait } from "./sampleGait";

const gait: IAutoMovieGait = {
  name: "walk", period: 2, rootBob: { amplitude: 0.05, phase: 0.25, center: 0.1 },
  limbs: [
    { bone: "leftUpperLeg", duty: 0.5, phase: 0, amplitude: 10 },
    { bone: "leftUpperLeg", duty: 0.5, phase: 0.25, amplitude: 4, axis: "twist" },
  ],
};

test("gait samples retain independent axes without a closing duplicate", () => {
  const result: ReturnType<typeof sampleGait> = sampleGait(["actor", gait, 4]);
  assert.ok(result.success);
  const { poses } = result.value;
  assert.deepEqual(poses.map((pose) => pose.joints[0]!.flexion), [10, 0, -10, 0]);
  assert.deepEqual(poses.map((pose) => pose.joints[0]!.twist), [0, -4, 0, 4]);
  assert.ok(nclose(poses[0]!.root!.translation.y, 0.15));
  assert.ok(nclose(poses[2]!.root!.translation.y, 0.05));
  assert.equal(poses[0]!.joints[0]!.abduction, null);
  assert.ok(!sampleGait(["actor", gait, 0]).success);
  assert.ok(!sampleGait(["actor", { ...gait, limbs: [
    gait.limbs[0]!, { ...gait.limbs[0]!, axis: "flexion" },
  ] }, 3]).success);
});
