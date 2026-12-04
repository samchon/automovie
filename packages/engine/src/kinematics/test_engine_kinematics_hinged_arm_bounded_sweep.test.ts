import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedArticulation,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_hinged_arm_bounded_sweep(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const prepared: IAutoMovieHingedArmSwivel.IPreparedTarget =
    AutoMovieEngineHingedArmSwivel.prepare({
      midOffset: { x: 0, y: -1, z: 0 },
      midRest: identity,
      endOffset: { x: 0, y: -1, z: 0 },
      hinge: { x: 1, y: 0, z: 0 },
    })({ worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: identity }).target(
      { x: 0, y: -1, z: -1 },
      { min: 0, max: Math.PI },
    );
  const solve: ReturnType<
    typeof AutoMovieEngineKinematics.prepareHingedArmArticulation
  > = AutoMovieEngineKinematics.prepareHingedArmArticulation({ tie: 1 });
  let bounds: number = 0;
  let probes: number = 0;
  function deviation(low: number, high: number): number {
    return Math.min(
      1.25 + Math.max(0, 40 - high, low - 42),
      1.5 + Math.max(0, 200 - high, low - 202),
    );
  }
  const chosen: IAutoMovieHingedArticulation | null = solve({
    prepared,
    bound: () => (low: number, high: number): number => {
      ++bounds;
      return deviation(low, high);
    },
    score: (_upper, _lower, swivel: number) => {
      ++probes;
      return {
        overshoot: 0,
        deviation: deviation(swivel, swivel),
        tiebreak: (): number => (swivel >= 190 && swivel <= 215 ? 0 : 1),
      };
    },
  });
  assert.ok(
    chosen?.swivel === 200 && chosen.deviation === 1.5 && chosen.second === 0,
    "equal buckets keep the earlier candidate with the better second key",
  );
  assert.ok(
    bounds < 360 && probes < 360,
    "two active groups need fewer bound and score reads than one full turn",
  );

  for (const elsewhere of [0, 2]) {
    const result: IAutoMovieHingedArticulation | null = solve({
      prepared,
      bound: () => deviation,
      excluded: () => (low: number, high: number): boolean =>
        low >= 190 && high <= 215,
      score: (_upper, _lower, swivel: number) => ({
        overshoot: swivel >= 190 && swivel <= 215 ? 1 : elsewhere,
        deviation: deviation(swivel, swivel),
      }),
    });
    assert.ok(
      elsewhere === 0
    ? result?.swivel === 40 && result.overshoot === 0
    : result?.swivel === 200 && result.overshoot === 1,
      "a legal minimum stands and an entirely illegal solve restores the refused arc",
    );
  }

  const seed: number = 180.5;
  const retried: IAutoMovieHingedArticulation | null = solve({
    prepared,
    incumbent: { branch: 0, swivel: seed },
    bound: () => (low: number, high: number): number =>
      low <= seed && seed <= high ? 0 : deviation(low, high),
    score: (_upper, _lower, swivel: number) => ({
      overshoot: 0,
      deviation: swivel === seed ? 0 : deviation(swivel, swivel),
      tiebreak: (): number => (swivel >= 190 && swivel <= 215 ? 0 : 1),
    }),
  });
  assert.ok(
    retried?.swivel === 200 && retried.deviation === 1.5,
    "a better off-grid incumbent starts pruning but never becomes the answer",
  );
}
