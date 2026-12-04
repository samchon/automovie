import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_hinged_arm_admission(): void {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const chain: IAutoMovieHingedChainGeometry = {
    upper: { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: identity,
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -5, z: 0 },
    range: { min: -Math.PI / 2, max: 0 },
  };
  const atTarget = AutoMovieEngineHingedArmSwivel.prepare(chain)(chain.upper);
  const prepared: IAutoMovieHingedArmSwivel.IPreparedTarget = atTarget.target(
    chain.target,
    chain.range,
  );
  const branches = prepared.branches();
  assert.ok(
    branches !== null &&
    branches.length > 0 &&
    branches.every(({ shortfall }) => Math.abs(shortfall - 3) <= 2 * Number.EPSILON),
    "the geometric branches report the distance beyond the chain's reach",
  );
  const solve = AutoMovieEngineKinematics.prepareHingedArmArticulation({});
  const solved = solve({
    prepared,
    score: () => ({ overshoot: 0, deviation: 0 }),
  });
  assert.ok(
    solved !== null && Math.abs(solved.shortfall - 3) <= 2 * Number.EPSILON,
    "the articulation retains the geometric shortfall",
  );

  function pole(): number {
    return 0;
  }
  assert.ok(
    AutoMovieEngineKinematics.prepareHingedArmArticulation({ placed: true })({
    prepared: atTarget.target({ x: 0, y: -1, z: -1 }, chain.range),
    near: { branch: 1, swivel: 0, tolerance: 0.01 },
    pole,
    score: () => ({ overshoot: 0, deviation: 0 }),
})?.shortfall === 0,
    "a reachable placed pole has a valid continuation",
  );
}
