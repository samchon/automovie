import type { IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jumpAbsorptionMissed } from "./jumpAbsorptionMissed";

const SOLE: readonly IAutoMovieMotionHumanFoot.ISocket[] = [
  { socket: "heel", point: { x: 0, y: 0.02, z: 0 } },
  { socket: "ball", point: { x: 0.03, y: 0, z: 0.2 } },
];

test("takes the largest of the miss, each socket's height and its footprint distance", () => {
  // The heel stands 0.02 m up on its print; the ball lies 0.03 m off its print.
  const targets: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0.2 }];
  assert.ok(Math.abs(jumpAbsorptionMissed(0, SOLE, targets) - 0.03) <= 1e-15);
  assert.equal(jumpAbsorptionMissed(0.05, SOLE, targets), 0.05);
});

test("reads a socket below the floor by its depth", () => {
  const sole: readonly IAutoMovieMotionHumanFoot.ISocket[] = [{ socket: "heel", point: { x: 0, y: -0.04, z: 0 } }];
  assert.ok(Math.abs(jumpAbsorptionMissed(0, sole, [{ x: 0, y: -0.04, z: 0 }]) - 0.04) <= 1e-15);
});
