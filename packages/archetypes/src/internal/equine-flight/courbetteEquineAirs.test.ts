import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { courbetteEquineAirs } from "./courbetteEquineAirs";

const G: number = 9.80665;

function column(x: number, z: number): readonly IAutoMovieVector3[] {
  return [1.25, 0.875, 0.5, 0.25, 0].map((y: number): IAutoMovieVector3 => ({ x, y, z }));
}

const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: {
    leftFore: column(0.25, 0.625),
    rightFore: column(-0.25, 0.625),
    leftHind: column(0.25, -0.625),
    rightHind: column(-0.25, -0.625),
  },
  centre: { x: 0, y: 1, z: 0 },
  trunk: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  chain: (limb: AutoMovieArchetypeQuadrupedBody.Limb, trunk: AutoMovieArchetypeFrame.IMotion): readonly IAutoMovieVector3[] =>
    BODY.chains[limb].map((point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x + trunk.translation.x,
      y: point.y + trunk.translation.y,
      z: point.z + trunk.translation.z,
    })),
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

/** A horse facing +X: yaw 90 degrees about +Y. */
const START: IEquineStanceRowsState = {
  trunk: { rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, translation: { x: 0, y: 0, z: 0 } },
  anchors: {
    leftFore: { x: 0.625, y: 0, z: -0.25 },
    rightFore: { x: 0.625, y: 0, z: 0.25 },
    leftHind: { x: -0.625, y: 0, z: -0.25 },
    rightHind: { x: -0.625, y: 0, z: 0.25 },
  },
};

/** A levade that raises the trunk by a quarter metre per share, its hooves placed. */
const LEVADE: IEquineStanceRowsPlan = {
  cue: { kind: "rear", pitch: 32.5, from: 0, entry: 1, hold: 1.5, exit: 1 },
  start: START,
  end: START,
  keys: [1],
  events: [{ label: "foresOff", entry: true, time: 0.5 }],
  goal: (share: number): IEquineBodyPoseGoal => ({
    trunk: { rotation: START.trunk.rotation, translation: { x: 0, y: 0.25 * share, z: 0 } },
    limbs: {
      leftFore: { kind: "placed", anchor: START.anchors.leftFore, fold: 0 },
      rightFore: { kind: "placed", anchor: START.anchors.rightFore, fold: 0 },
      leftHind: { kind: "placed", anchor: START.anchors.leftHind, fold: 0 },
      rightHind: { kind: "placed", anchor: START.anchors.rightHind, fold: 0 },
    },
  }),
};

function cue(leaps: number): AutoMovieArchetypeEquineStanceCue.ICourbette {
  return { kind: "courbette", leaps, from: 0, entry: 1, hold: 1.5, exit: 1 };
}

describe("courbetteEquineAirs", (): void => {
  test("refuses a leap count that is not a positive whole number", (): void => {
    assert.throws(() => courbetteEquineAirs(BODY, cue(0), LEVADE), RangeError);
    assert.throws(() => courbetteEquineAirs(BODY, cue(-1), LEVADE), RangeError);
    assert.throws(() => courbetteEquineAirs(BODY, cue(2.5), LEVADE), RangeError);
  });

  test("ends 0.35 m per leap ahead along the heading, keeping the levade's keys and events", (): void => {
    const plan = courbetteEquineAirs(BODY, cue(3), LEVADE);
    assert.equal(plan.keys, LEVADE.keys);
    assert.equal(plan.events, LEVADE.events);
    assert.ok(Math.abs(plan.end.trunk.translation.x - 1.05) < 1e-12);
    assert.ok(Math.abs(plan.end.trunk.translation.z) < 1e-12);
    assert.ok(Math.abs(plan.end.anchors.leftHind.x - (-0.625 + 1.05)) < 1e-12);
    // The entry is the levade's; the exit comes down from the shifted levade.
    assert.deepEqual(plan.goal(0.5), LEVADE.goal(0.5));
    const exit = plan.goal(1.5);
    assert.ok(Math.abs(exit.trunk.translation.y - 0.125) < 1e-12);
    assert.ok(Math.abs(exit.trunk.translation.x - 1.05) < 1e-12);
  });

  test("flies each leap g (T / n)² / 8 high from the held levade, moving one leap on", (): void => {
    const plan = courbetteEquineAirs(BODY, cue(3), LEVADE);
    const hold = plan.hold;
    assert.ok(hold !== undefined);
    const period: number = 1.5 / 3;
    const apex: number = (G * period * period) / 8;
    // The middle of the second leap: one leap on, half of the next.
    const middle = hold(1.5 * period);
    assert.ok(Math.abs(middle.trunk.translation.y - (0.25 + apex)) < 1e-12);
    assert.ok(Math.abs(middle.trunk.translation.x - 1.5 * 0.35) < 1e-12);
    const fore = middle.limbs.leftFore;
    assert.ok(fore.kind === "placed" && Math.abs(fore.anchor.x - (0.625 + 0.35)) < 1e-12);
    assert.equal(middle.limbs.rightHind.kind, "folded");
    // The last leap ends on the ground three leaps on, past which time holds.
    assert.ok(Math.abs(hold(1.5).trunk.translation.x - 1.05) < 1e-12);
    assert.deepEqual(hold(2), hold(1.5));
  });
});
