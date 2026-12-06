import { AutoMovieEngineMotionBallistic } from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A free sports ball with still-air drag reads its prepared flight by time.
 *
 * Scenarios:
 *
 * 1. With k = 1/2 and no gravity, a ball coasts from 2 m/s. Read its end
 *    before the middle, repeat the middle and check both boundary holds.
 * 2. Passive spin halves in 0.5 s and the fixed visual rotation is retained.
 * 3. A ball launched downward at its 2 m/s terminal speed falls at that rate.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares two free ball flights through the public ballistic entry and reads translation, rates and attitude directly.
 * @evidence contracts/development/testing.md#independent-expectations The coast has displacement 2 log(1 + t) and speed 2 / (1 + t). With gravity 2 m/s² the terminal drop balances drag exactly.
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the drag factor, elapsed time and independent motion oracles.
 */
export function test_engine_motion_ballistic_neutral_drag(): void {
  const origin: IAutoMovieVector3 = { x: 1, y: 3, z: 0 };
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
  const drag: IAutoMovieProjectile.IDrag = {
    coefficient: 1,
    area: 1,
    mass: 1,
    density: 1,
  };
  const coast: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin,
      velocity: { x: 2, y: 0, z: 0 },
      gravity: still,
      radius: 0.1,
      start: 3,
      end: 4,
      drag,
      spin: {
        angular: { x: 0, y: 0, z: 4 },
        gyration: 2 / 5,
        mass: 1,
        magnus: 0,
        halflife: 0.5,
      },
      attitude: { kind: "fixed", rotation },
    });
  TestValidator.predicate(
    "the free leg has no impacts",
    coast.impacts.length === 0,
  );
  for (const second of [4, 3.5, 2, 5, 3.5]) {
    const elapsed: number = Math.min(1, Math.max(0, second - 3));
    const state: AutoMovieEngineMotionBallistic.IState = coast.at(second);
    TestValidator.predicate(
      `coast state at ${second} seconds`,
      vclose(state.position, { x: 1 + 2 * Math.log1p(elapsed), y: 3, z: 0 }, 1e-4) &&
        vclose(state.velocity, { x: 2 / (1 + elapsed), y: 0, z: 0 }, 1e-4) &&
        state.angular !== undefined &&
        vclose(state.angular, { x: 0, y: 0, z: 4 * 2 ** (-2 * elapsed) }, 1e-12) &&
        state.rotation !== undefined &&
        qclose(state.rotation, rotation, 1e-12),
    );
  }

  const drop: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin,
      velocity: { x: 0, y: -2, z: 0 },
      gravity: { x: 0, y: -2, z: 0 },
      radius: 0.1,
      end: 0.5,
      drag,
    });
  const fallen: AutoMovieEngineMotionBallistic.IState = drop.at(0.5);
  TestValidator.predicate(
    "gravity and drag balance at terminal speed",
    vclose(fallen.position, { x: 1, y: 2, z: 0 }, 1e-12) &&
      vclose(fallen.velocity, { x: 0, y: -2, z: 0 }, 1e-12),
  );
}
