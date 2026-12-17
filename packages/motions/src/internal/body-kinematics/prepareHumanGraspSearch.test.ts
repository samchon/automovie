import assert from "node:assert/strict";
import { test } from "vitest";
import { nclose, qclose, vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGraspPlacement } from "../grasp/IHumanGraspPlacement";
import { graspPlacement } from "../grasp/graspPlacement";
import { preparePoint } from "../hand-placement/human-hand/preparePoint";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { GraspReach } from "./prepare-human-grasp-search/GraspReach";
import type { IQuery } from "./prepare-human-grasp-search/IQuery";
import type { IStages } from "./prepare-human-grasp-search/IStages";
import { prepareHumanGraspSearch } from "./prepareHumanGraspSearch";

test("assemble one walked stance across grasp turns and a lift", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const { bones }: motionActionContext.IDisplay = motionActionContext.prepareDisplay(body)(posture);
  const hand: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightHand]!;
  const bend: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const wrist: IAutoMovieMotionHumanHand.IWrist = {
    point: hand.worldPosition, rotation: hand.worldRotation,
  };
  const placements: IHumanGraspPlacement[] = [
    graspPlacement(-30, 0, wrist),
    graspPlacement(30, 0, wrist),
  ];
  let reads: number = 0;
  const fixed: IAutoMovieMotionHumanPosture = {
    ...posture,
    joints: {
      ...posture.joints,
      get head(): readonly [number, number, number] {
        ++reads;
        return [0, 0, 0];
      },
    },
  };
  const search: IQuery = prepareHumanGraspSearch(body, "right", true)(fixed, bend);
  const result: GraspReach = search(placements, [], undefined, [],
    { bound: 1, measure: (): number => 2 }, undefined, { lift: () => wrist });
  assert.equal(result.keys.length, 2);
  assert.equal(reads, 1);
});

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

  // An intermediate ranking needs the arm reference immediately. A full
  // pose reader completes the winning hand once, even with digit goals.
  const tip: IAutoMovieVector3 = preparePoint(body, "right", "indexTip")(bones);
  const withDigits: IAutoMovieMotionHumanPosture = {
    ...posture, digits: { rightIndex: { point: tip, surface: "tip" } },
  };
  const deferred: GraspReach = prepare(withDigits, bend)([first], [], undefined, []);
  const beforePose: number = reads;
  assert.deepEqual(deferred.reference, narrow.reference);
  assert.equal(reads, beforePose);
  const finished: GraspReach["pose"] = deferred.pose;
  assert.ok(reads > beforePose);
  const afterPose: number = reads;
  assert.equal(deferred.pose, finished);
  assert.equal(reads, afterPose);
  const immediate: GraspReach = prepareHumanGraspSearch(body, "right")(withDigits, bend)(
    [first], [], undefined, [],
  );
  assert.deepEqual(finished, immediate.pose);

  // Two rankings at one stance reuse the lift, while a new lift reader
  // or a new stance must rebuild it. Demand judges remain live each time.
  let lifts: number = 0;
  const fullReads: boolean[] = [];
  function lift(): IAutoMovieMotionHumanHand.IWrist {
    ++lifts;
    return wrist;
  }
  function demand(): IAutoMovieMotionHumanGrasp.IKey[] {
    return [{
      posture: {
        ...posture,
        digits: { rightIndex: { point: tip, surface: "tip" } },
      },
      bend, wrist,
      judge: (frames: IAutoMovieResolvedBones): number => {
        fullReads.push(frames[AutoMovieCoreBoneIndex.leftFoot] !== undefined);
        return Math.abs(frames[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.y);
      },
    }];
  }
  const declared: GraspReach = search(
    [first], [], demand, [], undefined, undefined, { lift },
  );
  const expanded: GraspReach = search(
    [first], [], demand, [], undefined, undefined, { lift, handJudge: true },
  );
  assert.equal(lifts, 1);
  assert.deepEqual(fullReads, [true, false]);
  assert.equal(expanded.keys.length, 3);
  // Identical arithmetic for the reused lift and the demanded hand frame.
  assert.ok(nclose(declared.keys[1]!.miss, expanded.keys[1]!.miss, 0));
  assert.ok(nclose(declared.keys[2]!.judged, expanded.keys[2]!.judged, 1e-12));
  const changed: GraspReach = search(
    [first], [], undefined, [], undefined, undefined,
    { lift: (): IAutoMovieMotionHumanHand.IWrist => {
      ++lifts;
      return { ...wrist, point: { ...wrist.point, x: wrist.point.x + 10 } };
    } },
  );
  assert.ok(changed.keys[1]!.miss > 1000);
  assert.equal(lifts, 2);
  prepare(posture, bend, true)([first], [], undefined, [], undefined, undefined, { lift });
  assert.equal(lifts, 3);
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
    carryTier: (placement: IHumanGraspPlacement): 0 | 1 => placement === other ? 0 : 1,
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

  // A wrist outside the opening annulus cannot win the nearest pass.
  // Once the short carry fails it can still be the best fallback. Keep
  // authored ties, and do not fit the more distant wrist to prove it.
  let farFits: number = 0;
  const farther: IHumanGraspPlacement = graspPlacement(0, 0, {
    point: { ...wrist.point, x: wrist.point.x + 40 },
    get rotation(): typeof wrist.rotation {
      ++farFits;
      return wrist.rotation;
    },
  });
  const right: IHumanGraspPlacement = graspPlacement(30, 0, beyond.wrist);
  const left: IHumanGraspPlacement = graspPlacement(-30, 0, { ...beyond.wrist });
  const alternatives: IHumanGraspPlacement[] = [farther, left, right, first];
  const bounds: IStages = {
    carryTolerance: tolerance,
    openingMiss: (goal: IAutoMovieMotionHumanHand.IWrist): number =>
      goal === wrist ? 0 : goal === farther.wrist ? 30000 : 8000,
  };
  function carry(goal: IAutoMovieMotionHumanHand.IWrist): IAutoMovieMotionHumanGrasp.IKey[] {
    return goal === wrist ? [{ posture, bend, wrist: {
      point: { ...wrist.point, x: wrist.point.x + 25 }, rotation: wrist.rotation,
    } }] : [held];
  }
  const outside: GraspReach = search(alternatives, [], carry, [], undefined, undefined, bounds);
  assert.equal(outside.turn, -30);
  assert.equal(farFits, 0);
  const exhaustive: GraspReach = search(
    alternatives, [], carry, [], undefined, undefined, { carryTolerance: tolerance },
  );
  assert.ok(farFits > 0);
  assert.deepEqual(outside, exhaustive);
  const closedOnly: GraspReach = search(
    alternatives, [], carry, [], undefined,
    (goal: IAutoMovieMotionHumanHand.IWrist): boolean => goal !== left.wrist,
    bounds,
  );
  assert.equal(closedOnly.turn, 30);
  const unrestricted: GraspReach = search(
    alternatives, [], carry, [], undefined, (): boolean => false, bounds,
  );
  assert.deepEqual(unrestricted, exhaustive);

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

  // All 108 placements fail admission. Their unreachable wrists put every
  // exact floor above every preference. Repeat three material placements
  // so the stress case needs only three independent initial arm fits.
  const positive: IHumanGraspPlacement = graspPlacement(30, 0, { ...beyond.wrist });
  const neutral: IHumanGraspPlacement = graspPlacement(0, 0, { ...beyond.wrist });
  const negative: IHumanGraspPlacement = graspPlacement(-30, 0, { ...beyond.wrist });
  const repeated: IHumanGraspPlacement[] = [];
  for (let group: number = 0; group < 36; ++group)
    repeated.push(positive, neutral, negative);
  const visited: number[] = [];
  let admissions: number = 0;
  const allRefused: GraspReach = search(
    repeated, [],
    (goal: IAutoMovieMotionHumanHand.IWrist): IAutoMovieMotionHumanGrasp.IKey[] => {
      visited.push(goal === positive.wrist ? 30 : goal === neutral.wrist ? 0 : -30);
      return [];
    },
    [],
    { bound: 1, measure: (): number => 2 },
    (): boolean => {
      ++admissions;
      return false;
    },
  );
  assert.equal(admissions, 108);
  assert.equal(allRefused.turn, 0);
  assert.equal(visited.length, 108);
  for (let group: number = 0; group < 36; ++group) {
    assert.equal(visited[group], 0);
    assert.equal(visited[36 + 2 * group], 30);
    assert.equal(visited[37 + 2 * group], -30);
  }

  // The general callback can repurpose a wrist when it builds the next
  // goal. Its first pose must have been solved before the second request.
  const immediate: IQuery = prepareHumanGraspSearch(body, "right")(posture, bend);
  const location: IAutoMovieVector3 = { ...wrist.point };
  let read: boolean = false;
  const mutable: IAutoMovieMotionHumanHand.IWrist = {
    get point(): IAutoMovieVector3 {
      read = true;
      return location;
    },
    rotation: { ...wrist.rotation },
  };
  const downstream: IAutoMovieMotionHumanHand.IWrist[] = [];
  const publicChoice: GraspReach = immediate(
    (turn: number): IAutoMovieMotionHumanHand.IWrist => {
      if (turn === 30) {
        assert.ok(read);
        location.x = beyond.wrist.point.x;
        // Half a turn about world X, mutating the original quaternion.
        mutable.rotation.x = wrist.rotation.w;
        mutable.rotation.y = -wrist.rotation.z;
        mutable.rotation.z = wrist.rotation.y;
        mutable.rotation.w = -wrist.rotation.x;
      }
      return mutable;
    },
    [0],
    (goal: IAutoMovieMotionHumanHand.IWrist): IAutoMovieMotionHumanGrasp.IKey[] => {
      downstream.push(goal);
      return [{ posture, bend, wrist: goal }];
    },
    [0, 30],
  );
  assert.equal(publicChoice.turn, 0);
  assert.ok(vclose(publicChoice.wrist.point, wrist.point, 0));
  // The absolute quaternion dot product rounds at machine precision.
  assert.ok(qclose(publicChoice.wrist.rotation, wrist.rotation, 1e-12));
  assert.equal(downstream.length, 1);
  assert.ok(vclose(downstream[0]!.point, wrist.point, 0));
  assert.ok(qclose(downstream[0]!.rotation, wrist.rotation, 1e-12));
  assert.equal(publicChoice.keys.length, 2);
  assert.ok(publicChoice.keys[1]!.miss <= tolerance);
  assert.ok(publicChoice.miss <= tolerance);
  const displayed: IAutoMovieResolvedBone =
    body.poseResolution.resolveMap(publicChoice.pose)[AutoMovieCoreBoneIndex.rightHand]!;
  assert.ok(vclose(displayed.worldPosition, publicChoice.shown.point, 1e-12));
  assert.ok(qclose(displayed.worldRotation, publicChoice.shown.rotation, 1e-12));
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
