import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { syntheticArmPath } from "../../test/motions/armPlanner/syntheticArmPath";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryTrajectory } from "./prepareHumanArmTrajectoryTrajectory";

test("moving goals avoid collider snapshots except across a possible hold", (): void => {
  const times: number[] = [0, 1, 2, 3, 4, 5, 6];
  const { problem }: ReturnType<typeof syntheticArmPath> = syntheticArmPath(times);
  const reads: number[] = [];
  const fits: number[] = [];
  // The target stops at 2 s. The bend changes at 4 s, then the target
  // moves again and leaves the reachable range at 6 s.
  const goals: IAutoMovieHumanLimbGoal[] = [0, 1, 2, 2, 2, 3, 100].map(
    (x, k): IAutoMovieHumanLimbGoal => ({
      point: { x: x / 16, y: 1, z: 0 },
      bend: { x: 0, y: k === 4 ? 1 : 0, z: 0 },
      get clear(): readonly IAutoMovieMotionHumanColliders.IPlaced[] {
        reads.push(k);
        return [];
      },
    }),
  );
  const result: ReturnType<typeof prepareHumanArmTrajectoryTrajectory> =
    prepareHumanArmTrajectoryTrajectory({
      body: problem.body,
      span: { start: 0, ready: 1, relax: 6, end: 6 },
      arms: problem.arms,
      waypoints: () => times,
      aimed: () => (t) => goals[t]!,
      at: (t) => ({
        goals: [goals[t]!],
        pose: problem.bases[t]!.pose,
        posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
      }),
      problem: () => problem,
    }, undefined, [
      (pose, goal) => {
        fits.push(goals.indexOf(goal));
        return goal.point.x > 1
          ? {
              success: false,
              value: null,
              errors: [toHumanMotionError({
                kind: "reach",
                axis: "target",
                value: goal.point,
                reason: "outside the fixture's reach",
                fix: "move the target closer",
              })],
            }
          : { success: true, value: { pose, seed: null } };
      },
    ], prepareHumanArmTrajectoryContext(problem.body, ["right"]));
  assert.equal(result.success, false);
  assert.deepEqual(fits, [1, 2, 4, 5, 6]);
  assert.deepEqual(reads, [2, 3, 4]);
});
