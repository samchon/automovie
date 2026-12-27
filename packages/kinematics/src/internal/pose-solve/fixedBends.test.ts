import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { fixedBends } from "./fixedBends";
import { movePose } from "./movePose";
import { pullSlope } from "./pullSlope";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

const make = (fixed: boolean) => {
  const problem = stateProblem(askPose(stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.25 }, { length: 0.75 }]), fixed }],
    statements: [
      wishFrame({ id: "bend", of: onBody("arm", "tip"), hold: { y: 0.8 } }),
      wishFrame({ id: "other", of: onBody("arm", "tip"), hold: { x: 0, z: 0 } }),
    ],
  })));
  const state = readState(problem, problem.props.near);
  const y = state.rows.flat().find((row) => row.part === "y" && !row.implied)!;
  const pulls = new Map([[y, y.tolerance]]);
  return { problem, state, pulls };
};

test("the signed bend of two links agrees with the carried slope in both directions", () => {
  const { problem, state, pulls } = make(true);
  const steps = Float64Array.of(0.5, 2);
  const seen = fixedBends(problem, state, pulls, steps);
  assert.ok(seen);
  const slope = pullSlope(problem, pulls);
  assert.ok(slope);
  // y = .25 cos(q0) + .75 cos(q0 + q1).
  const expected = [[-0.25, -0.75], [-0.75, -3]];
  for (const i of [0, 1]) {
    const h = 1e-5;
    const at = (t: number) => slope(movePose(problem, state.pose,
      Float64Array.from(steps, (step, j) => i === j ? t * step : 0)))!;
    const high = at(h);
    const low = at(-h);
    for (const j of [0, 1]) {
      const bend = seen[i]![j]!;
      assert.ok(Math.abs(bend - expected[i]![j]!) < 1e-12);
      assert.ok(Math.abs(bend - (high[j]! - low[j]!) * steps[j]! / (2 * h)) < 1e-8);
    }
  }
});

test("a free root uses the nearby slope and reads just the pulling wish", () => {
  const { problem, state, pulls } = make(false);
  assert.equal(fixedBends(problem, state, pulls, new Float64Array(problem.freedoms.length).fill(1)), null);
  const other = state.rows.flat().find((row) => row.part === "z" && !row.implied)!;
  let reads = 0;
  const watched = new Proxy(other.ask!, {
    get(target, key) {
      ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const asks = new Map(problem.ground.asks);
  asks.set(other.statement, [watched]);
  const ground = { ...problem.ground, asks };
  const slope = pullSlope({ ...problem, ground }, pulls);
  assert.ok(slope);
  const here = slope(state.pose);
  assert.ok(here);
  assert.equal(reads, 0);
  const full = readState({ ...problem, ground }, state.pose);
  assert.ok(reads > 0);
  const row = full.rows.flat().find((one) => one.part === "y" && !one.implied)!;
  assert.deepEqual(here, row.change.map((v) => v * row.tolerance));
});
