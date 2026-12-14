import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { graspPlacement } from "../grasp/graspPlacement";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanGraspSearch } from "./prepareHumanGraspSearch";

/**
 * Overlapping turn lists may reuse only the initial fit for one posture.
 *
 * Scenarios:
 *
 * 1. A widened list reuses the initial arm fit, preserves the first equal
 *    score when no wrist passes admission and evaluates the new stroke.
 * 2. A fresh posture reader fits the same placement again.
 */
test("shares a fixed grasp across passes but ranks each stroke anew", async () => {
  const body = await humanFixtureBody("m-average");
  const { digits: _digits, ...posture } = motionActionContext(body, {}).entry.posture;
  const { bones } = motionActionContext.prepareDisplay(body)(posture);
  const hand = bones[AutoMovieCoreBoneIndex.rightHand]!;
  const bend = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const wrist: IAutoMovieMotionHumanHand.IWrist = {
    point: hand.worldPosition,
    rotation: hand.worldRotation,
  };
  let reads = 0;
  const first = graspPlacement(-30, 0, {
    get point(): IAutoMovieVector3 {
      ++reads;
      return wrist.point;
    },
    rotation: wrist.rotation,
  });
  const other = graspPlacement(30, 0, wrist);
  const prepare = prepareHumanGraspSearch(body, "right", true);
  const search = prepare(posture, bend, true);
  const narrow = search([first], [], undefined, []);
  const once = reads;
  assert.ok(once > 0);
  const wide = search(
    [first, other], [], () => [{ posture, bend, wrist }], [],
    undefined, () => false,
  );
  assert.equal(reads, once);
  assert.equal(wide.turn, -30);
  assert.deepEqual(wide.pose, narrow.pose);
  assert.equal(narrow.keys.length, 1);
  assert.equal(wide.keys.length, 2);
  const fresh = prepare(posture, bend, true)([first], [], undefined, []);
  assert.ok(reads > once);
  assert.deepEqual(fresh, narrow);
});
