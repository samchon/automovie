import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

export function test_engine_kinematics_balance_outcome(): void {
  const w0: number = Math.sqrt(AutoMovieEngineGravity.STANDARD);
  const support: IAutoMovieVector3[] = [
    { x: -0.1, y: 0, z: -0.1 },
    { x: 0.1, y: 0, z: -0.1 },
    { x: 0.1, y: 0, z: 0.1 },
    { x: -0.1, y: 0, z: 0.1 },
  ];
  const body = { mass: 70, length: 1, reach: 0.5, margin: 0.1, step: 0.4 };
  const outcome = AutoMovieEngineKinematics.prepareResolveAutoMovieBalanceOutcome(
    body,
  );
  function moment(j: number): AutoMovieEngineKinematics.IBalanceMoment {
    return {
      centre: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      impulse: { x: j, y: 0, z: 0 },
      at: { x: 0, y: 1.5, z: 0 },
      support,
    };
  }
  const a: number = Math.exp(w0 * 0.4);
  const absorb: number = 70 * w0 * 0.1;
  const stepBound: number =
    70 * w0 * (0.1 + ((0.6 * a) / (a - 1)) * Math.exp(-w0 * 0.4));

  // 1.
  const bounds = outcome(moment(1)).bounds;
  assert.ok(
    Math.abs(bounds.absorb - absorb) <= 1e-9 &&
    Math.abs(bounds.step - stepBound) <= 1e-9,
    "bounds",
  );
  const still = outcome(moment(0));
  assert.deepEqual(
    [still.outcome, still.bounds.absorb, still.bounds.step],
    ["absorb", Infinity, Infinity],
    "still",
  );

  // 2.
  const j: number = 0.9 * absorb;
  const absorbed = outcome(moment(j));
  assert.deepEqual([absorbed.outcome, absorbed.steps], ["absorb", []], "absorbed");
  assert.ok(
    Math.abs(absorbed.velocity.x - j / 70) <= 1e-15 &&
    Math.abs(absorbed.angular.z + 0.5 * j) <= 1e-12 &&
    absorbed.angular.x === 0,
    "momentum",
  );

  // 3.
  const stepped = outcome(moment(1.1 * absorb));
  assert.ok(
    stepped.outcome === "step" &&
    stepped.steps.length === 1 &&
    Math.abs(stepped.steps[0]!.x - (0.1 + 0.01 * a)) <= 1e-12,
    "one step",
  );

  // 4.
  const fallen = outcome(moment(2 * stepBound));
  assert.deepEqual([fallen.outcome, fallen.steps], ["fall", []], "fall");

  // 5.
  assert.ok(
    throwsError((): unknown => AutoMovieEngineKinematics.prepareResolveAutoMovieBalanceOutcome({ ...body, mass: 0 })(moment(1)), "positive mass"),
    "mass",
  );
  assert.ok(
    throwsError((): unknown => outcome({ ...moment(1), support: [] }), "support point"),
    "support",
  );
}
