import {
  AutoMovieEngineMotionBallistic,
  AutoMovieEnginePhysicalProjectile,
} from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Automatic plane and explicit contact continuations give the same rebound.
 *
 * Scenarios:
 * 1. A spinning ball on a smooth plane keeps its tangential speed and spin.
 * 2. A sliding rebound takes the full available Coulomb impulse.
 * 3. A gripping rebound takes only the impulse needed to stop sliding.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the three friction regimes and compares both public rebound paths.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the outgoing states from prepared plane flight and explicit projectile continuation.
 * @evidence contracts/development/testing.md#independent-expectations The ball arrives with 2 m/s of slip and 3 m/s of normal velocity change. The prescribed tangential impulses per mass are zero, 0.3 and 4/7 m/s.
 */
export function test_engine_motion_ballistic_rebound_parity(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const angular: IAutoMovieVector3 = { x: 0, y: 0, z: -4 };
  const radius: number = 0.25;
  const gyration: number = 2 / 5;
  const restitution: number = 0.5;
  const time: number = 0.25;
  const projectile: IAutoMovieProjectile = {
    origin: { x: 0, y: 0.75, z: 0 },
    velocity: { x: 3, y: -2, z: 0 },
    gravity: zero,
  };
  for (const [friction, impulse] of [
    [0, 0],
    [0.1, 0.3],
    [1, 4 / 7],
  ] as const) {
    const automatic: AutoMovieEngineMotionBallistic.IPrepared =
      AutoMovieEngineMotionBallistic.prepare({
        ...projectile,
        radius,
        end: 0.5,
        impacts: [{ point: zero, normal: up, restitution, friction }],
        spin: { angular, gyration, mass: 1, magnus: 0 },
      });
    const continuation: IAutoMovieProjectileContinue.ISegment =
      AutoMovieEnginePhysicalProjectile.prepareContinueFlight(projectile, {
        kind: "bounce",
        restitution,
        friction,
        ball: { radius, gyration, spin: angular },
      })({ time, point: { x: 0.75, y: 0, z: 0 }, normal: up, collider: "floor" });
    const atImpact: AutoMovieEngineMotionBallistic.IState = automatic.at(time);
    const velocity: IAutoMovieVector3 = { x: 3 - impulse, y: 1, z: 0 };
    const spin: IAutoMovieVector3 = { x: 0, y: 0, z: -4 - 10 * impulse };
    TestValidator.predicate(
      `both rebound paths resolve friction ${friction}`,
      automatic.impacts.length === 1 &&
        nclose(automatic.impacts[0]!.time, time, 1e-12) &&
        atImpact.angular !== undefined &&
        vclose(atImpact.velocity, velocity, 1e-12) &&
        vclose(atImpact.angular, spin, 1e-12) &&
        continuation.kind === "flight" &&
        continuation.spin !== undefined &&
        vclose(continuation.projectile.velocity, velocity, 1e-12) &&
        vclose(continuation.spin, spin, 1e-12),
    );
  }
}
