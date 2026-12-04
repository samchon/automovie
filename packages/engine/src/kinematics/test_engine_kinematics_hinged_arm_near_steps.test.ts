import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArticulation,
  IAutoMovieHingedChainGeometry,
  IAutoMovieSwivelNear,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

/**
 * A continued hinged fit moves its swivel at most one sweep step either way of
 * its seed for each of the seed's `steps`, a rate of one step a frame, and one
 * step where `steps` is absent.
 *
 * Scenarios, on two one-metre segments reaching a target inside their span, with
 * a score least at a swivel of 10 degrees and rising either way of it:
 *
 * 1. The cold fit finds the score's least swivel, 10 degrees.
 * 2. A seed at 0 degrees with no `steps` moves one step toward it, to 1 degree;
 *    with `steps` 1 the fit equals the one without, to the bit.
 * 3. With `steps` 4 the seed moves four steps, to 4 degrees, and with `steps` 20,
 *    a bracket wider than the distance, it reaches 10 degrees.
 * 4. A seed at 20 degrees with `steps` 4 moves four steps the other way, to 16
 *    degrees.
 */
export function test_engine_kinematics_hinged_arm_near_steps(): void {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const chain: IAutoMovieHingedChainGeometry = {
    upper: { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: identity,
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -1, z: -1 },
    range: { min: -Math.PI, max: 0 },
  };
  const prepared = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper).target(
    chain.target,
    chain.range,
  );
  const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({});
  const LEAST: number = 10;
  const TOLERANCE: number = 0.01;
  function fit(near?: IAutoMovieSwivelNear): IAutoMovieHingedArticulation {
    const solved: IAutoMovieHingedArticulation | null =
      solve({
        prepared,
        ...(near === undefined ? {} : { near }),
        score: (_upper, _lower, swivel: number) => {
          const turn: number = swivel - LEAST;
          const off: number = turn - 360 * Math.round(turn / 360);
          return { overshoot: 0, deviation: off * off };
        },
      });
    if (solved === null) throw new Error("the target lies inside the span");
    return solved;
  }
  function near(swivel: number, steps?: number): IAutoMovieSwivelNear {
    return {
      branch: cold.branch,
      swivel,
      tolerance: TOLERANCE,
      ...(steps === undefined ? {} : { steps }),
    };
  }
  function close(actual: number, expected: number): boolean {
    const turn: number = actual - expected;
    return Math.abs(turn - 360 * Math.round(turn / 360)) <= 2 * TOLERANCE;
  }

  const cold: IAutoMovieHingedArticulation = fit();
  assert.ok(close(cold.swivel, LEAST), "the cold fit finds the score's least swivel");

  const STEP: number = AutoMovieEngineHingedArmSwivel.STEP;
  const one: IAutoMovieHingedArticulation = fit(near(0));
  assert.ok(close(one.swivel, STEP), "a seed with no steps moves one step toward the least swivel");
  assert.deepEqual(
    fit(near(0, 1)),
    one,
    "a seed of one step fits as one with no steps, to the bit",
  );
  assert.ok(close(fit(near(0, 4)).swivel, 4 * STEP), "a seed of four steps moves four steps");
  assert.ok(
    close(fit(near(0, 20)).swivel, LEAST),
    "a bracket wider than the distance reaches the least swivel",
  );
  assert.ok(
    close(fit(near(20, 4)).swivel, 20 - 4 * STEP),
    "a seed past the least swivel moves the other way",
  );
}
