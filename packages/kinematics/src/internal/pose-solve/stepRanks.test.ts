import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { movePose } from "./movePose";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";
import { stepRanks } from "./stepRanks";

function approach(side: number, ranks: readonly number[]) {
  const sphere = {
    kind: "sphere" as const, id: "ball", material: "steel", radius: 0.0625, transform: TRIAL_ORIGIN,
  };
  const slider = drawChain("slider", [{
    length: 0.25,
    motion: { type: "axes", axes: [{
      id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 },
      range: { least: -0.25, most: 0.25 }, rest: 0,
    }] },
    solids: [sphere],
  }]);
  const staged = stateBodies({
    bodies: [
      { rig: slider, fixed: true },
      {
        rig: {
          type: "rig", id: "target", materials: slider.materials,
          links: [{ id: "target", mass: null, solids: [sphere] }],
        },
        fixed: true,
        place: { ...TRIAL_ORIGIN, position: { x: side * 0.140625, y: 0, z: 0 } },
      },
    ],
    statements: [...ranks.map((rank, index): IAutoMovieStagingStatement => ({
      type: "goal", id: "close" + index, rank, when: { type: "moment", at: atMoment("start") },
      aim: {
        type: "measure", tolerance: 0.001, within: { most: 0 },
        measure: { type: "clearance", a: { bodies: ["slider"] }, b: { bodies: ["target"] } },
      },
    })), {
      ...goalOnValue({
        id: "return", at: atMoment("start"), body: "slider",
        of: "joint-1", axis: "along", value: 0, spread: 0,
      }),
      rank: 3,
    }],
  });
  const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: staged.staging.bodies.map(({ rig }) => rig),
  }).value;
  const pair = { type: "apart" as const, a: prepared.first[0]! + 1, b: prepared.first[1]!, gap: 0 };
  const problem = stateProblem(askPose(staged, {
    solids: {
      ...prepared, slack: 0.0005,
      pairs: [
        ...ranks.map((rank, index) => ({ pair, statement: staged.numbers.get("close" + index)!, rank })),
        { pair, statement: null, rank: 2 },
      ],
    },
  }));
  return { problem, staged };
}

test.each([-1, 1])("a shared margin changes only earlier closing ranks from side %i", (side) => {
  for (const ranks of [[1, 4], [4, 1], [1, 1], [2], [4]]) {
    const { problem, staged } = approach(side, ranks);
    const start = readState(problem, staged.pose);
    const caps = start.rows.flat().filter(({ pair, upper }) => pair >= 0 && upper < 0);
    assert.equal(caps.length, ranks.length);
    const direct = caps.filter(({ directUpper }) => directUpper !== undefined);
    assert.equal(direct.length, 1);
    const margin = direct[0]!.directUpper!;
    for (const row of caps) {
      assert.equal(row.rankedUpper, ranks[row.pair]! < 2 ? margin : undefined);
      assert.equal(row.upper, -0.015625 / 0.001);
    }
    if (!ranks.includes(1)) continue;
    const trial = stepRanks(problem, start, 1, null);
    assert.ok(trial.success);
    const moved = readState(problem, movePose(problem, staged.pose, trial.value.step));
    const gap = moved.rows[1]![0]!.value;
    assert.ok(gap > 0 && gap <= 0.0001, JSON.stringify({ ranks, gap, side }));
    assert.ok(Math.abs(trial.value.promised[1]!.most - gap / 0.001) <= 1e-12);
  }
});

test.each([-1, 1])("a ranked approach keeps the solid margin and scores the stated gap from side %i", (side) => {
  const { problem, staged } = approach(side, [1]);
  const start = readState(problem, staged.pose);
  const before = start.rows[1]![0]!;
  assert.equal(before.value, 0.015625);
  assert.equal(before.upper, -0.015625 / 0.001);
  const held = stepRanks(problem, start, 1, () => true);
  assert.ok(held.success);
  assert.ok(held.value.step.every((x) => x === 0));
  assert.equal(held.value.promised[1]!.most, 0);
  // The original upper bound also scores an incomplete approach, with
  // the cost now measured from a different coordinate than this pose.
  const midway = movePose(problem, staged.pose, Float64Array.of(side * 0.0078125));
  const moving = readState(problem, midway);
  const cap = 0.00390625;
  const limited = stepRanks(problem, moving, cap / problem.freedoms[0]!.step, null);
  assert.ok(limited.success);
  const distance = limited.value.step[0]! * side;
  assert.ok(distance > 0 && distance <= cap + 1e-12);
  const partial = readState(problem, movePose(problem, midway, limited.value.step));
  const remaining = partial.rows[1]![0]!.value;
  assert.ok(remaining > 0.001);
  assert.ok(Math.abs(limited.value.promised[1]!.most - remaining / 0.001) <= 1e-12);
  // At exact contact the weaker request to return cannot pull the slider
  // off the surface, even by the interior margin used during approach.
  const touch = movePose(problem, staged.pose, Float64Array.of(side * 0.015625));
  const closed = readState(problem, touch);
  assert.equal(closed.rows[1]![0]!.value, 0);
  const rest = stepRanks(problem, closed, 1, () => false);
  assert.ok(rest.success);
  assert.ok(rest.value.step.every((x) => x === 0));
  assert.equal(rest.value.promised[1]!.most, 0);
  for (const keep of [null, () => false]) {
    const trial = stepRanks(problem, start, 1, keep);
    assert.ok(trial.success);
    const moved = readState(problem, movePose(problem, staged.pose, trial.value.step));
    const gap = moved.rows[1]![0]!.value;
    assert.ok(gap > 0 && gap <= 0.0001, JSON.stringify({ gap, side }));
    assert.equal(moved.rows[1]![0]!.upper, -gap / 0.001);
    assert.equal(moved.misses[1]!.most, gap / 0.001);
    assert.ok(moved.misses[3]!.most > 1);
    assert.ok(Math.abs(trial.value.promised[1]!.most - gap / 0.001) <= 1e-12);
    assert.deepEqual(moved.findings, []);
  }
});
