import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmTrajectoryBridge } from "./prepareHumanArmTrajectoryBridge";

test("fills only missing interior poses on the shared carrier clock", () => {
  const bridge = prepareHumanArmTrajectoryBridge(
    [2, 2.25, 3, 3.75, 4],
    [0.1, 0.5, 0.9],
  );
  const ends = [[[0], [10]], [[5], [15]]] as const;
  let reads: number = 0;
  function reference(arm: number, ratio: number): number[] {
    ++reads;
    return [arm * 5 + ratio * 10];
  }
  const poses = bridge(ends, [
    (_, q) => [...q],
    (ratio, q) => ratio === 0.5 ? undefined : [...q],
  ], reference);
  assert.ok(poses);
  assert.equal(reads, 6);
  // The second arm's reached keys are symmetric about t = 3.
  for (const [a, arm] of poses.entries()) {
    assert.equal(arm.length, 3);
    for (const [k, angle] of [1, 5, 9].entries())
      assert.ok(nclose(arm[k]![0]!, angle + a * 5, 1e-10));
  }
  assert.equal(bridge(ends, [(_, q) => [...q], () => undefined], reference), undefined);
});
