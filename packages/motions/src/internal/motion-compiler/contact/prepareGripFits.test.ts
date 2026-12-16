import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handover } from "../../action-placement/prepare-pace-human-motion/handover";
import type { GraspStance } from "../../body-kinematics/prepare-human-grasp-search/GraspStance";
import { prepareFit } from "../../body-kinematics/prepare-human-grasp-search/prepareFit";
import { prepareGraspStance } from "../../body-kinematics/prepare-human-grasp-search/prepareGraspStance";
import { prepareHumanGraspSearch } from "../../body-kinematics/prepareHumanGraspSearch";
import { graspPlacement } from "../../grasp/graspPlacement";
import { prepareHumanLimbReference } from "../../mobility-aids/crutches/prepareHumanLimbReference";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareGripFits } from "./prepareGripFits";

test("two hands rank the same turns as exhaustive fitting and only share solved arm goals", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { digits: _digits, ...posture }: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const { bones }: motionActionContext.IDisplay = motionActionContext.prepareDisplay(body)(posture);
  const prepare: ReturnType<typeof prepareGraspStance> = prepareGraspStance(body);
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  const settled: ReturnType<typeof handover> = handover({ fixed: placed.fixed, arms: [], seats: undefined });
  let fits: number = 0;
  const checks: string[] = [];
  const branches: string[] = [];
  function bind(owner: typeof placed): GraspStance {
    const reuse: NonNullable<ReturnType<typeof prepareGripFits>> = prepareGripFits(body, owner, "pushGrips")!;
    return prepare(posture, undefined, (pose: IAutoMoviePose, fit: GraspStance): GraspStance =>
      reuse(pose, (goals: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
        ++fits;
        return fit(goals);
      }),
    );
  }
  // A turn can close on either side of a cylindrical handle. Carry the
  // first turn beyond the right arm's reach while leaving the left tied.
  function rank(side: AutoMovieHumanSide, stance: GraspStance, mask: number): number {
    const hand: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
    const bend: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition;
    const choices: ReturnType<typeof graspPlacement>[] = [-30, 30].map((turn: number): ReturnType<typeof graspPlacement> => graspPlacement(turn, 0, {
      point: hand.worldPosition, rotation: hand.worldRotation,
    }));
    const targets: IAutoMovieMotionHumanGrasp.IKey[] = choices.map(({ wrist }: ReturnType<typeof graspPlacement>, i: number): IAutoMovieMotionHumanGrasp.IKey => ({
      posture, bend,
      wrist: side === "right" && i === 0
        ? { ...wrist, point: { ...wrist.point, z: wrist.point.z + 3 } }
        : wrist,
    }));
    const fit: ReturnType<typeof prepareFit> = prepareFit(body, side);
    const reference: ReturnType<typeof prepareHumanLimbReference> = prepareHumanLimbReference(`${side}Arm`);
    interface IChoice { turn: number; miss: number; admitted: boolean; }
    const all: IChoice[] = choices.map(({ turn, wrist }: ReturnType<typeof graspPlacement>, i: number): IChoice => {
      const initial: ReturnType<typeof fit> = fit({ wrist, bend, posture }, undefined, false);
      const carried: ReturnType<typeof fit> = fit(targets[i]!, reference(initial.pose), false);
      return { turn, miss: Math.max(initial.miss, carried.miss), admitted: (mask & (1 << i)) !== 0 };
    });
    // Equal turn penalties and opening costs leave the first authored
    // minimum. As in the direct law, no closure leaves a diagnostic fit.
    const admitted: IChoice[] = all.filter((choice: IChoice): boolean => choice.admitted);
    const expected: IChoice = (admitted.length === 0 ? all : admitted)
      .reduce((best: IChoice, next: IChoice): IChoice => next.miss < best.miss ? next : best);
    const search: ReturnType<ReturnType<typeof prepareHumanGraspSearch>> = prepareHumanGraspSearch(body, side, true, new Map([
      [posture, (): GraspStance => stance],
    ]))(posture, bend, true);
    function index(wrist: IAutoMovieMotionHumanHand.IWrist): number {
      return choices.findIndex((choice: ReturnType<typeof graspPlacement>): boolean => choice.wrist === wrist);
    }
    const result: ReturnType<typeof search> = search(choices, [], (wrist: IAutoMovieMotionHumanHand.IWrist): IAutoMovieMotionHumanGrasp.IKey[] => {
      const i: number = index(wrist);
      branches.push(side + i);
      return [targets[i]!];
    }, [], undefined, (wrist: IAutoMovieMotionHumanHand.IWrist): boolean => {
      const i: number = index(wrist);
      checks.push(side + i);
      return (mask & (1 << i)) !== 0;
    }, { carryTolerance: all[1]!.miss });
    // Turn is an authored label. Replaying the same fit permits zero millimetres of drift.
    assert.equal(result.turn, expected.turn);
    assert.ok(Math.abs(result.miss - expected.miss) <= 0);
    return result.turn;
  }
  for (const owner of [placed, settled]) {
    fits = checks.length = branches.length = 0;
    const stance: GraspStance = bind(owner);
    assert.equal(rank("left", stance, 3), -30);
    assert.equal(rank("right", stance, 3), 30);
    assert.deepEqual(checks, ["left0", "right0", "right1"]);
    assert.deepEqual(branches, checks);
    assert.equal(fits, owner === placed ? 6 : 0);
  }
  // Change material admission alone. Previously excluded candidates
  // must be reached, and every closure still observes the current input.
  checks.length = 0;
  const changed: GraspStance = bind(handover({ fixed: placed.fixed, arms: [], seats: undefined }));
  assert.equal(rank("left", changed, 2), 30);
  assert.equal(rank("right", changed, 0), 30);
  assert.deepEqual(checks, ["left0", "left1", "right0", "right1"]);
});

test("an altered support, elbow or opening reference invalidates the arm fit", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const pose: IAutoMoviePose = motionActionContext.prepareDisplay(body)(posture).pose;
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  const settled = (): ReturnType<typeof handover> => handover({ fixed: placed.fixed, arms: [], seats: undefined });
  const arm: IAutoMovieHumanLimbGoal = {
    point: { x: 0.3, y: 1, z: 0.3 },
    bend: { x: 0, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    elbow: "strain",
    reference: { upper: [0, 0, 0], lower: [0, 0, 0] },
  };
  let calls: number = 0;
  const fit: GraspStance = prepareGraspStance(body)(posture, pose);
  function read(owner: typeof placed, support: IAutoMoviePose, limbs: IAutoMovieMotionHumanPosture["limbs"]): void {
    prepareGripFits(body, owner, "pushGrips")!(support, (goals: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanResolveHumanPosture.ISeeded => {
      ++calls;
      return fit(goals);
    })(limbs);
  }
  read(placed, pose, { leftArm: arm });
  read(settled(), structuredClone(pose), { leftArm: structuredClone(arm) });
  assert.equal(calls, 1);
  read(settled(), pose, { leftArm: { ...arm, bend: { ...arm.bend, z: -0 } } });
  read(settled(), pose, { leftArm: { ...arm, reference: { upper: [0, 0, 0], lower: [0, 1, 0] } } });
  read(settled(), pose, { rightArm: arm });
  read(settled(), pose, { leftArm: arm, rightArm: arm });
  const moved: IAutoMoviePose = structuredClone(pose);
  moved.root!.translation.z += 0.1;
  read(settled(), moved, { leftArm: arm });
  assert.equal(calls, 6);
});

test("interleaved ordinary and wider grip searches retain each reached support", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { posture, pose } = motionActionContext(body, {}).entry;
  const placed: ReturnType<typeof handover> = handover(undefined, undefined, true);
  const fit: GraspStance = prepareGraspStance(body)(posture, pose);
  let calls: number = 0;
  function search(owner: typeof placed, shift: number): IAutoMoviePose[] {
    const ordinary = prepareGripFits(body, owner, "pickupGrips")!;
    const wider = prepareGripFits(body, owner, "pickupGrips")!;
    const poses: IAutoMoviePose[] = [];
    for (const [bind, x] of [[ordinary, 0.3], [wider, 0.306 + shift], [ordinary, 0.32], [wider, 0.326]] as const) {
      const candidate: GraspStance = bind(pose, (limbs): ReturnType<GraspStance> => {
        ++calls;
        return fit(limbs);
      });
      poses.push(candidate({ rightArm: {
        point: { x, y: 1, z: 0.3 }, bend: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 }, elbow: "strain",
      } }).pose);
    }
    return poses;
  }
  const initial: IAutoMoviePose[] = search(placed, 0);
  assert.equal(calls, 4);
  assert.deepEqual(search(handover({ fixed: placed.fixed, arms: [], seats: undefined }), 0), initial);
  assert.equal(calls, 4);
  const changed: IAutoMoviePose[] = search(handover({ fixed: placed.fixed, arms: [], seats: undefined }), 0.05);
  assert.equal(calls, 5);
  assert.notDeepEqual(changed[1], initial[1]);
  assert.deepEqual(changed.slice(2), initial.slice(2));
});
