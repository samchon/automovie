import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGraspPlacement } from "../grasp/IHumanGraspPlacement";
import { graspPlacement } from "../grasp/graspPlacement";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { GraspReach } from "./prepare-human-grasp-search/GraspReach";
import type { IQuery } from "./prepare-human-grasp-search/IQuery";
import type { IStages } from "./prepare-human-grasp-search/IStages";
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

/**
 * A carry's nearest pass can leave losing tails unread. When every carry
 * fails, equal floors and costs select the first authored placement even
 * if the other was tried first. Only the winner needs its whole stroke.
 */
test("resumes a failed carry at the next key in stable fallback order", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { digits: _digits, ...posture }: IAutoMovieMotionHumanPosture =
    motionActionContext(body, {}).entry.posture;
  const { bones }: motionActionContext.IDisplay = motionActionContext.prepareDisplay(body)(posture);
  const hand: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightHand]!;
  const bend: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const wrist: IAutoMovieMotionHumanHand.IWrist = {
    point: hand.worldPosition, rotation: hand.worldRotation,
  };
  const first: IHumanGraspPlacement = graspPlacement(-30, 0, wrist);
  const other: IHumanGraspPlacement = graspPlacement(30, 0, wrist);
  const search: IQuery = prepareHumanGraspSearch(body, "right", true)(posture, bend, true);
  const placements: IHumanGraspPlacement[] = [first, other];
  const tolerance: number = 1000;
  const stages: IStages = {
    carryTier: new Map([[other, 0], [first, 1]]),
    carryTolerance: tolerance,
  };
  const held: IAutoMovieMotionHumanGrasp.IKey = { posture, bend, wrist };
  const beyond: IAutoMovieMotionHumanGrasp.IKey = {
    posture, bend,
    wrist: { ...wrist, point: { ...wrist.point, x: wrist.point.x + 10 } },
  };
  const reads: string[] = [];
  let attempt: number = 0;
  function* stroke(): Generator<IAutoMovieMotionHumanGrasp.IKey> {
    const index: number = attempt++;
    reads.push(`start ${index}`);
    yield beyond;
    reads.push(`tail ${index}`);
    yield held;
  }
  const fallback: GraspReach = search(placements, [], stroke, [], undefined, (): boolean => true, stages);
  assert.equal(fallback.turn, -30);
  assert.equal(fallback.keys.length, 3);
  assert.ok(fallback.keys[1]!.miss > tolerance);
  assert.deepEqual(reads, ["start 0", "start 1", "tail 1"]);

  // A fresh query may supply a different stroke even at the same posture.
  reads.length = 0;
  attempt = 0;
  const chosen: GraspReach = search(
    placements, [], (): Iterable<IAutoMovieMotionHumanGrasp.IKey> =>
      attempt === 0 ? stroke() : [held], [],
    undefined, (): boolean => true, stages,
  );
  assert.equal(chosen.turn, -30);
  assert.equal(chosen.keys.length, 2);
  assert.deepEqual(reads, ["start 0"]);
  const nearest: GraspReach = search(placements, [], undefined, [], undefined, (): boolean => true, stages);
  assert.equal(nearest.turn, 30);
  const refused: GraspReach = search(placements, [], undefined, [], undefined, (): boolean => false, stages);
  assert.equal(refused.turn, -30);

  // Both tied lower bounds precede the exact score. A third placement
  // with an already worse preference must never reach the arm solver.
  let wristReads: number = 0;
  const dominated: IHumanGraspPlacement = {
    ...graspPlacement(120, 0, {
      get point(): IAutoMovieVector3 {
        ++wristReads;
        return wrist.point;
      },
      rotation: wrist.rotation,
    }),
    preference: nearest.miss + other.preference + 1,
  };
  const ranked: GraspReach = search([dominated, first, other], [], undefined, []);
  assert.equal(ranked.turn, -30);
  assert.equal(wristReads, 0);
  let screened: number = 0;
  const screenedWinner: GraspReach = search(
    [dominated, first, other], [], (): IAutoMovieMotionHumanGrasp.IKey[] => [], [],
    undefined, (goal: IAutoMovieMotionHumanHand.IWrist): boolean => {
      if (goal === dominated.wrist) ++screened;
      return true;
    },
  );
  assert.equal(screenedWinner.turn, -30);
  assert.equal(screened, 0);
  assert.equal(wristReads, 0);

  // The general callback can repurpose a wrist when it builds the next
  // goal. Its first pose must have been solved before the second request.
  const immediate: IQuery = prepareHumanGraspSearch(body, "right")(posture, bend);
  let location: IAutoMovieVector3 = wrist.point;
  let read: boolean = false;
  const mutable: IAutoMovieMotionHumanHand.IWrist = {
    get point(): IAutoMovieVector3 {
      read = true;
      return location;
    },
    rotation: wrist.rotation,
  };
  const publicChoice: GraspReach = immediate(
    (turn: number): IAutoMovieMotionHumanHand.IWrist => {
      if (turn === 30) {
        assert.ok(read);
        location = beyond.wrist.point;
      }
      return mutable;
    },
    [0], undefined, [0, 30],
  );
  assert.equal(publicChoice.turn, 0);
  assert.ok(publicChoice.miss <= tolerance);
});

/** A losing judgement can skip the tail only under a worst-key contract. */
test("keeps a closer refusal and skips a provably worse demand tail", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { digits: _digits, ...posture }: IAutoMovieMotionHumanPosture =
    motionActionContext(body, {}).entry.posture;
  const { bones }: motionActionContext.IDisplay = motionActionContext.prepareDisplay(body)(posture);
  const hand: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightHand]!;
  const bend: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const wrist: IAutoMovieMotionHumanHand.IWrist = {
    point: hand.worldPosition, rotation: hand.worldRotation,
  };
  const search: IQuery = prepareHumanGraspSearch(body, "right", true)(posture, bend);
  const placements: IHumanGraspPlacement[] = [0, 30, 60].map(
    (turn: number): IHumanGraspPlacement => graspPlacement(turn, 0, wrist),
  );
  const tails: number[] = [];
  let count: number = 0;
  function* demand(): Generator<IAutoMovieMotionHumanGrasp.IKey> {
    const index: number = count++;
    yield { posture, wrist, bend, judge: (): number => [2, 3, 1.5][index]! };
    tails.push(index);
    yield { posture, wrist, bend, judge: (): number => index === 0 ? 2 : 0 };
  }
  const nearest: GraspReach = search(placements, [], demand, [], {
    bound: 1,
    measure: (keys: readonly IAutoMovieMotionHumanGrasp.IKeyReading[]): number =>
      Math.max(...keys.map((key: IAutoMovieMotionHumanGrasp.IKeyReading): number => key.judged)),
  }, undefined, { worstKey: true });
  assert.equal(nearest.turn, 60);
  assert.deepEqual(tails, [0, 2]);
  count = 0;
  tails.length = 0;
  const last: GraspReach = search(placements, [], demand, [], {
    bound: 1,
    measure: (keys: readonly IAutoMovieMotionHumanGrasp.IKeyReading[]): number =>
      keys[keys.length - 1]!.judged,
  });
  assert.equal(last.turn, 30);
  assert.deepEqual(tails.slice(0, 2), [0, 1]);
});
