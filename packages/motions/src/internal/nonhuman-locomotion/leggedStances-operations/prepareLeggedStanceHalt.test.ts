import { AutoMovieEngineMotionCycle, AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ILeggedStride } from "../leggedStrides-operations/ILeggedStride";
import { prepareLeggedTableReading } from "../leggedTable-operations/prepareLeggedTableReading";
import { prepareLeggedStanceHalt } from "./prepareLeggedStanceHalt";

/** A one-second timed trajectory's plan. */
const TIMED = AutoMovieEngineMotionTrajectoryPlanner.timed([
  { time: 0, x: 0, z: 0 },
  { time: 1, x: 0, z: 1 },
]);
assert.ok(TIMED.success);

type Gait = "walk" | "trot";

function gait(stride: number, deviation: number): IAutoMovieGaitTable.IGait<"foot", "support"> {
  return {
    rows: [
      { speed: 1, stride, deviation, stance: 0.5 },
      { speed: 2, stride: stride / 2, deviation, stance: 0.5 },
    ],
    phases: { foot: 0 },
    bob: 0,
    nod: { range: 0, timing: "bob" },
    fold: { support: 0 },
    lift: { support: 0 },
  };
}

const props: IAutoMovieMotionLegged.IProps<Gait, "foot", "support"> = {
  table: {
    limbs: [{ effector: "foot", pair: "support", side: "left" }],
    order: ["walk", "trot"],
    gaits: { walk: gait(1.2, 0.1), trot: gait(0.8, 0.2) },
    reference: 1,
    hysteresis: 0,
    follow: { support: 0 },
  },
  // Four times the reference: speeds and stride times scale by 2.
  body: { withers: 4, hip: 1, tempo: 0.5 },
  trajectory: TIMED.plan,
};

/** A clock of strides `length` metres long along a steady 1 m/s straight of 20 m. */
function clock(length: number): IAutoMovieMotionCycle.IPlannedDistance {
  const planned = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 20 }],
    cruise: 1,
    startSpeed: 1,
    endSpeed: 1,
  });
  assert.ok(planned.success);
  return AutoMovieEngineMotionCycle.prepareFromDistance({
    name: "walk",
    profile: planned.plan.profile!,
    strides: [{ speed: 1, length }],
  });
}

const CYCLE: IAutoMovieMotionCycle.IPlannedDistance = clock(1);

function stride(gait: Gait): ILeggedStride<Gait> {
  return {
    index: 0,
    start: 0,
    end: 1,
    gait,
    lead: "left",
    cycle: CYCLE,
    base: 0,
    span: 1,
    slots: [],
    settled: 0,
    speed: 1,
    departs: false,
  };
}

describe("prepareLeggedStanceHalt", () => {
  test("reads the slowest stride time of the gait in force, at the body and tempo", () => {
    const halt = prepareLeggedStanceHalt(
      prepareLeggedTableReading(props),
      (t: number): ILeggedStride<Gait> => stride(t < 1 ? "walk" : "trot"),
    );
    // The slowest row's stride, shifted by tempo times its deviation, scaled.
    assert.equal(halt(0), (1.2 + 0.5 * 0.1) * 2);
    assert.equal(halt(1), (0.8 + 0.5 * 0.2) * 2);
  });
});
