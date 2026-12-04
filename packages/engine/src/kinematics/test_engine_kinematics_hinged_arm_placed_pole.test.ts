import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_hinged_arm_placed_pole(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const chain: IAutoMovieHingedChainGeometry = {
    upper: { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: identity,
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -1.5, z: -0.5 },
  };
  // The mid joint's distance from +X: least where it lies farthest toward +X.
  function score(upper: IAutoMovieQuaternion): {
    overshoot: number;
    deviation: number;
  } {
    return {
      overshoot: 0,
      deviation: -AutoMovieEngineQuaternion.rotateVector(upper, chain.midOffset)
        .x,
    };
  }
  function turn(a: number, b: number): number {
    return Math.abs(a - b - 360 * Math.round((a - b) / 360));
  }
  const prepared = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper).target(
    chain.target,
  );
  const placed = AutoMovieEngineKinematics.prepareHingedArmArticulation({
    placed: true,
  });
  const free = AutoMovieEngineKinematics.prepareHingedArmArticulation({})({
    prepared,
    score,
  });
  assert.ok(
    POLES.every((swivel: number): boolean => {
    const solved = placed({
        prepared,
        pole: (): number => swivel,
        score,
    });
    return solved !== null && turn(solved.swivel, swivel) <= 1e-9;
}),
    "the placed pole is answered where it lies",
  );
  assert.ok(
    free !== null &&
    POLES.some((swivel: number): boolean => turn(free.swivel, swivel) > 1),
    "the score alone chooses elsewhere",
  );
}

/** Placed poles, degrees of swivel. */
const POLES: readonly number[] = [-120, -30, 0, 45, 150];
