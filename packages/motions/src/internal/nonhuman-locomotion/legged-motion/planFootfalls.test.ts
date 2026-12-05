import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readLeggedTable } from "../leggedTable-operations/readLeggedTable";
import { planFootfalls } from "./planFootfalls";

type Gait = "walk" | "back" | "missing";
type Props = IAutoMovieMotionLegged.IProps<Gait, "foot", "support">;

const walking: IAutoMovieGaitTable.IGait<"foot", "support"> = {
  rows: [
    { speed: 1, stride: 1, deviation: 0, stance: 0.5 },
    { speed: 2, stride: 1, deviation: 0, stance: 0.5 },
  ],
  phases: { foot: 0 },
  bob: 0,
  nod: { range: 0, timing: "bob" },
  fold: { support: 0 },
  lift: { support: 0 },
};
const table: Props["table"] = {
  limbs: [{ effector: "foot", pair: "support", side: "left" }],
  order: ["walk"],
  gaits: { walk: walking, back: walking },
  reference: 1,
  hysteresis: 0,
  follow: { support: 0 },
};
const body: Props["body"] = { withers: 1, hip: 1 };
const line: IAutoMovieMotionTrajectory.ITrajectory = {
  start: { x: 0, z: 0, heading: 0 },
  legs: [{ kind: "straight", length: 3 }],
  cruise: 1,
  startSpeed: 1,
  endSpeed: 1,
};

/** The footfalls of a plan, read from its own table. */
function footfalls(props: Props): ReturnType<typeof planFootfalls<Gait, "foot">> {
  return planFootfalls(props, readLeggedTable(props));
}

/** The admitted trajectory plan. */
function prepared(
  result: IAutoMovieMotionTrajectory.IResult,
): IAutoMovieMotionTrajectory.IPlan {
  assert.ok(result.success, !result.success ? result.reason : undefined);
  return result.plan;
}

describe("planFootfalls", () => {
  test("reports why a trajectory has no stride speed profile", () => {
    const cases = [
      {
        trajectory: AutoMovieEngineMotionTrajectoryPlanner.timed([
          { time: 0, x: 0, z: 0 },
          { time: 1, x: 0, z: 1 },
        ]),
        axis: "trajectory",
        value: "timed",
      },
      {
        trajectory: AutoMovieEngineMotionTrajectoryPlanner.plan({
          ...line,
          startSpeed: 0,
          endSpeed: 0,
          acceleration: 1,
          deceleration: 1,
          jerk: 2,
        }),
        axis: "trajectory.jerk",
        value: 2,
      },
    ] as const;
    for (const { trajectory, axis, value } of cases) {
      const result = footfalls({
        table,
        body,
        trajectory: prepared(trajectory),
      });
      assert.ok(!result.success);
      assert.deepEqual([result.axis, result.value], [axis, value]);
    }
  });

  test("requires a backward gait and refuses a conflicting reverse cue", () => {
    const trajectory = prepared(
      AutoMovieEngineMotionTrajectoryPlanner.plan({
        ...line,
        legs: [{ kind: "straight", length: 3, reverse: true }],
      }),
    );
    const missing = footfalls({ table, body, trajectory });
    assert.ok(!missing.success);
    assert.equal(missing.axis, "trajectory.legs[0].reverse");

    const conflict = footfalls({
      table: { ...table, backward: "back" },
      body,
      trajectory,
      cues: [{ start: 0, end: 3, gait: "walk" }],
    });
    assert.ok(!conflict.success);
    assert.equal(conflict.axis, "cues[0].gait");
  });

  test("refuses tempo outside its bounds and a missing mass for a mass rule", () => {
    const trajectory = prepared(
      AutoMovieEngineMotionTrajectoryPlanner.plan(line),
    );
    const tempo = footfalls({
      table,
      body: { ...body, tempo: 2 },
      trajectory,
    });
    assert.ok(!tempo.success);
    assert.equal(tempo.axis, "body.tempo");
    assert.deepEqual(tempo.feasible, {
      type: "range",
      minimum: -1,
      maximum: 1,
      unit: "",
    });

    const mass = footfalls({
      table: {
        ...table,
        order: ["walk", "back"],
        gaits: {
          ...table.gaits,
          back: {
            ...walking,
            change: { type: "mass", speed: 2, mass: 40, exponent: 0.2 },
          },
        },
      },
      body,
      trajectory,
    });
    assert.ok(!mass.success);
    assert.equal(mass.axis, "body.mass");
  });

  test("pinpoints an absent gait or overlapping window in the cue list", () => {
    const trajectory = prepared(
      AutoMovieEngineMotionTrajectoryPlanner.plan(line),
    );
    const cases: readonly {
      cues: NonNullable<Props["cues"]>;
      axis: string;
    }[] = [
      { cues: [{ start: 0, end: 1, gait: "missing" }], axis: "cues[0].gait" },
      {
        cues: [
          { start: 0, end: 2, gait: "walk" },
          { start: 1, end: 3, gait: "walk" },
        ],
        axis: "cues[1].from",
      },
    ];
    for (const { cues, axis } of cases) {
      const result = footfalls({
        table,
        body,
        trajectory,
        cues,
      });
      assert.ok(!result.success);
      assert.equal(result.axis, axis);
    }
  });

  test("reports the available gait range when the trajectory is too fast", () => {
    const trajectory = prepared(
      AutoMovieEngineMotionTrajectoryPlanner.plan({
        ...line,
        cruise: 3,
        startSpeed: 3,
        endSpeed: 3,
      }),
    );
    const result = footfalls({ table, body, trajectory });
    assert.ok(!result.success);
    assert.equal(result.axis, "trajectory.speed");
    assert.deepEqual(result.feasible, {
      type: "range",
      minimum: 1,
      maximum: 2,
      unit: "m/s",
    });
  });
});
