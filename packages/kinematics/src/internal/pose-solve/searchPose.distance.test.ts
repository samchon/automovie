import type { IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { followBase } from "./followBase";
import { leaveSaddle } from "./leaveSaddle";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";

function cart(id: string, length = 0.5, least = -1, most = 1) {
  return drawChain(id, [{
    length,
    motion: { type: "axes", axes: [{
      id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least, most }, rest: 0,
    }] },
  }]);
}

function distance(value: number, projected = false): IAutoMovieStagingGoal {
  return {
    type: "goal", id: "distance", rank: 10,
    when: { type: "moment", at: atMoment("start") },
    aim: {
      type: "measure", within: { least: value, most: value },
      measure: {
        type: "distance", from: TRIAL_WORLD, to: onBody("cart", "tip"),
        ...(projected && { along: { x: 1, y: 0, z: 0 } }),
      },
    },
  };
}

function slide(body: string, value: number) {
  return goalOnValue({
    id: "slide", at: atMoment("start"), body, of: "joint-1", axis: "along", value, spread: 0,
  });
}

test("a slide leaves a stationary distance in either direction", () => {
  const stated = stateBodies({
    bodies: [{ rig: cart("cart"), fixed: true }], statements: [distance(1)],
  });
  const problem = stateProblem(askPose(stated));
  const first = readState(problem, stated.pose);
  const miss = (rows: typeof first.rows) =>
    rows.flat().find(({ statement }) => statement === stated.numbers.get("distance"))!;
  assert.equal(miss(first.rows).change[0], 0);
  for (const mirrored of [false, true]) {
    const left = leaveSaddle(problem, first, 20, mirrored);
    assert.ok(left.state);
    const x = left.state.pose.bodies[0]!.values[0]!;
    assert.ok(mirrored ? x < 0 : x > 0);
    assert.ok(Math.abs(miss(left.state.rows).lower) < Math.abs(miss(first.rows).lower));
  }
  const found = searchPose(problem);
  const x = found.state.pose.bodies[0]!.values[0]!;
  assert.ok(Math.abs(Math.sqrt(0.25 + x * x) - 1) <= 0.001);
  assert.equal(found.stopped, "settled");
});

test("a proved miss on another slide preserves the distance and its own lower bound", () => {
  for (const rank of [1, 10, 100]) {
    const other = { ...slide("other", 1.25), rank };
    const goal = distance(1);
    for (const statements of [[other, goal], [goal, other]]) {
      const stated = stateBodies({
        bodies: [{ rig: cart("cart"), fixed: true }, { rig: cart("other"), fixed: true }],
        statements,
      });
      const result = AutoMovieKinematicsPoseSolve.solve(askPose(stated));
      assert.ok(result.success);
      const { answers, pose } = result.value;
      const outcome = (id: string) => answers.find(({ statement }) => statement === stated.numbers.get(id))!.outcome;
      assert.equal(outcome("distance").type, "met");
      const outside = outcome("slide");
      assert.equal(outside.type, "impossible");
      assert.deepEqual(outside.remains, { value: 0.25, unit: "m" });
      const x = pose.bodies[0]!.values[0]!;
      assert.ok(Math.abs(Math.sqrt(0.25 + x * x) - 1) <= 0.001);
      assert.equal(pose.bodies[1]!.values[0], 1);
    }
  }
});

test("a signed distance, a coincident tip and a shorter request keep their own minima", () => {
  for (const [height, value, projected, expected] of [
    [0.5, -0.5, true, -0.5], [0, 0.5, false, 0.5], [0.5, 0.25, false, 0],
  ] as const) {
    const stated = stateBodies({
      bodies: [{ rig: cart("cart", height), fixed: true }], statements: [distance(value, projected)],
    });
    const found = searchPose(stateProblem(askPose(stated)));
    const x = found.state.pose.bodies[0]!.values[0]!;
    assert.ok(Math.abs((projected ? x : Math.abs(x)) - expected) <= 0.001);
    if (value < height && !projected) assert.equal(x, 0);
  }
});

test("an untried slide is undecided until it has a round to move", () => {
  const stated = stateBodies({
    bodies: [{ rig: cart("cart"), fixed: true }], statements: [slide("cart", 0.1)],
  });
  const result = AutoMovieKinematicsPoseSolve.solve(askPose(stated, { rounds: 0 }));
  assert.ok(result.success);
  assert.equal(result.value.rounds, 0);
  assert.equal(result.value.stopped, "rounds");
  assert.equal(result.value.eased, false);
  assert.equal(result.value.answers[0]!.outcome.type, "undecided");
  assert.equal(result.value.pose.bodies[0]!.values[0], 0);
  const tried = AutoMovieKinematicsPoseSolve.solve(askPose(stated));
  assert.ok(tried.success);
  assert.equal(tried.value.answers[0]!.outcome.type, "met");
  assert.ok(Math.abs(tried.value.pose.bodies[0]!.values[0]! - 0.1) <= 0.001);
});

test("a part too small to change the remainder preserves the full miss", () => {
  // At 2^1023 the count overflows. At 1e20 it fits, but the remainder still rounds to one.
  for (const distance of [8.98846567431158e307, 1e20]) for (const x of [distance, -distance]) {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
      tolerance: { distance: 1 },
      statements: [wishFrame({ id: "far", of: onBody("arm", "tip"), hold: { x } })],
    });
    const problem = stateProblem(askPose(stated));
    const first = readState(problem, stated.pose);
    const ground = { ...problem.ground, get sweepPlan(): never {
      return assert.fail("a repeated target must not enter the next pose reading");
    } };
    const answer = followBase({ ...problem, ground }, first, 20);
    assert.equal(answer.stopped, "stalled");
    assert.equal(answer.rounds, 0);
    assert.equal(answer.eased, false);
    assert.equal(answer.state, first);
    assert.ok(answer.state.misses.some(({ most }) => most === distance));
  }
});
