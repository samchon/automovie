import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handover } from "../action-placement/prepare-pace-human-motion/handover";
import type { GraspReach } from "../body-kinematics/prepare-human-grasp-search/GraspReach";
import { prepareHumanGraspSearch } from "../body-kinematics/prepareHumanGraspSearch";
import { preparePoint } from "../hand-placement/human-hand/preparePoint";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IGraspDemand } from "./IGraspDemand";
import { graspPlacement } from "./graspPlacement";
import { prepareFixedGraspPlacements } from "./prepareFixedGraspPlacements";
import { prepareGraspDemandKey } from "./prepareGraspDemandKey";
import { prepareGraspStroke } from "./prepareGraspStroke";

test("settlement repeats the demand reader but fits only a changed destination", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const source: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  let reads: number = 0;
  const posture: IAutoMovieMotionHumanPosture = {
    ...source.entry.posture,
    joints: {
      ...source.entry.posture.joints,
      get head(): readonly [number, number, number] {
        ++reads;
        return [0, 0, 0];
      },
    },
  };
  const entry: IAutoMovieMotionHumanActionContext["entry"] = { ...source.entry, posture };
  const { bones }: motionActionContext.IDisplay = motionActionContext.prepareDisplay(body)(posture);
  const hand: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightHand]!;
  const wrist: IAutoMovieMotionHumanHand.IWrist = { point: hand.worldPosition, rotation: hand.worldRotation };
  const bend: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition;
  const demand: IGraspDemand = {
    posture, bound: 1, back: 0,
    tool: {
      side: "right", tip: { x: 0, y: 0, z: 0 }, axis: { x: 0, y: 1, z: 0 },
      edge: { x: 1, y: 0, z: 0 }, rolls: true, length: 0, span: null,
    },
    frame: { point: preparePoint(body, "right", "grip")(bones), rotation: hand.worldRotation },
  };
  // Tool readers can supply coordinates outside an object's enumerable fields.
  Object.defineProperty(demand.frame.point, "z", { enumerable: false });
  const ride: IAutoMovieMotionHumanGrasp.IKey = {
    posture, bend, wrist: { ...wrist, point: { ...wrist.point } },
  };
  let requests: number = 0;
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  function rank(settled: boolean, openingOnly: boolean = false): GraspReach {
    const context: IAutoMovieMotionHumanActionContext = {
      ...source, entry,
      ...(settled ? { settled: true, handover: handover({ arms: [], seats: undefined, fixed: placed.fixed }) }
        : { handover: placed }),
    };
    const key: ReturnType<typeof prepareGraspDemandKey> = prepareGraspDemandKey(body, "right");
    const measure: ReturnType<typeof prepareGraspStroke> = prepareGraspStroke(context, "right");
    const search: ReturnType<ReturnType<typeof prepareHumanGraspSearch>> = prepareHumanGraspSearch(body, "right", true)(posture, bend);
    const fixed: ReturnType<typeof prepareFixedGraspPlacements> =
      prepareFixedGraspPlacements(context, "right", posture, bend);
    reads = 0;
    return search([graspPlacement(0, 0, wrist)], [], (): IAutoMovieMotionHumanGrasp.IKey[] => {
      if (openingOnly) return [];
      ++requests;
      return [measure({ ...ride }), measure(key(demand), demand)];
    }, [], undefined, undefined, { ...fixed, handJudge: true });
  }
  const initial: GraspReach = rank(false, true);
  const assembled: number = reads;
  const expected: number = initial.shown.point.x;
  initial.shown.point.x += 1;
  const reused: GraspReach = rank(true, true);
  assert.ok(reads < assembled, "unchanged entry assembled the stance again");
  assert.equal(reused.shown.point.x, expected);
  const original: number = wrist.point.x;
  wrist.point.x += 0.25;
  assert.notDeepEqual(rank(true, true).reference, reused.reference);
  wrist.point.x = original;
  const opening: GraspReach = rank(false);
  const first: number = reads;
  const held: GraspReach = rank(true);
  const repeated: number = reads;
  assert.ok(reads < first, "unchanged settlement repeated the arm fit");
  assert.deepEqual(held.keys, opening.keys);
  ride.wrist.point.z = wrist.point.z + 2;
  const moved: GraspReach = rank(true);
  assert.ok(reads > repeated, "a changed ride must be refitted");
  assert.ok(moved.keys[1]!.miss > 1000);
  ride.wrist.point.z = wrist.point.z;
  demand.frame.point.z += 2;
  const changed: GraspReach = rank(true);
  assert.ok(changed.keys[2]!.judged > 1);
  assert.equal(requests, 4);
});
