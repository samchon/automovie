import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { crowHopsEquineStanceMoves } from "./crowHopsEquineStanceMoves";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";

const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: { leftFore: [], rightFore: [], leftHind: [], rightHind: [] },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (): readonly IAutoMovieVector3[] => [],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

const CUE: AutoMovieArchetypeEquineStanceCue.ICrowHops = {
  kind: "crowHops",
  count: 2,
  pitch: 10,
  from: 0,
  entry: 2,
  hold: 0,
  exit: 0.5,
};

/**
 * The buck a hop repeats: its trunk rises its share in metres, and only a
 * buck rises at all.
 */
function planner<Id extends string, D extends string>(
  _body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.Cue,
): IEquineStanceRowsPlan {
  const rise: number = cue.kind === "buck" ? 1 : 0;
  return {
    cue,
    start,
    end: start,
    keys: [1],
    // A buck event at entry time 0.5, where the minimum-jerk share is 0.5.
    events: [
      { label: "leftHindOff", entry: true, time: 0.5 },
      { label: "leftHindOn", entry: false, time: 0.5 },
    ],
    goal: (share: number): IEquineBodyPoseGoal => ({
      trunk: {
        rotation: start.trunk.rotation,
        translation: { x: 0, y: rise * share, z: 0 },
      },
      limbs: placedEquineStanceSupport(start.anchors),
    }),
  };
}

describe("crowHopsEquineStanceMoves", (): void => {
  const plan: IEquineStanceRowsPlan = crowHopsEquineStanceMoves(
    BODY,
    START,
    CUE,
    planner,
  );

  test("repeats the cue's buck once per hop, each rising and setting down again", (): void => {
    // sin²(π · 2 · share): tops at shares 1/4 and 3/4, down at 0 and 1/2.
    assert.equal(plan.goal(0).trunk.translation.y, 0);
    assert.equal(plan.goal(0.25).trunk.translation.y, 1);
    assert.ok(Math.abs(plan.goal(0.5).trunk.translation.y) < 1e-30);
    assert.equal(plan.goal(0.75).trunk.translation.y, 1);
    assert.deepEqual(plan.keys, [0.25, 0.75, 1, 2]);
  });

  test("stands as it began from the last hop on", (): void => {
    assert.deepEqual(plan.end, START);
    assert.notEqual(plan.end, START);
    assert.deepEqual(plan.goal(1).trunk, START.trunk);
    assert.deepEqual(plan.goal(2).trunk, START.trunk);
  });

  test("places each buck event on each hop's rise and fall", (): void => {
    // The buck's share 0.5 is reached a quarter of the way into each hop and
    // again three quarters in, both on the run's minimum-jerk entry clock.
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const expected: readonly [string, number][] = [
      ["leftHindOff", 0.125],
      ["leftHindOn", 0.375],
      ["leftHindOff", 0.625],
      ["leftHindOn", 0.875],
    ];
    assert.equal(plan.events.length, expected.length);
    for (const [index, event] of plan.events.entries()) {
      const want: [string, number] | undefined = expected[index];
      if (want === undefined) return assert.fail(`no event ${index}`);
      assert.equal(event.label, want[0]);
      assert.equal(event.entry, true);
      assert.ok(Math.abs(share(event.time) - want[1]) < 1e-9);
    }
    assert.ok(
      plan.events.every(
        (event: IEquineStanceRowsEvent): boolean => event.entry,
      ),
    );
  });
});
