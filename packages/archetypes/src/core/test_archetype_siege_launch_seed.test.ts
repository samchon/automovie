import {
  AutoMovieArchetypeSiegeEngine,
  type AutoMovieArchetype,
} from "@automovie/archetypes";
import { AutoMovieEngineAir } from "@automovie/engine";
import type { IAutoMovieProjectileState } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { siegeThrow } from "../../../../tooling/test-runner/src/support/archetypes/siegeThrow";

/**
 * A throw is deterministic from its pin's second, and a drag-free flight from
 * its launch lands where the closed form puts it.
 *
 * Scenarios, for each kind at three seeds:
 *
 * 1. The same pin second gives the same throw: the same release second, place and
 *    velocity, bit for bit.
 * 2. A later pin second shifts the throw whole: the release second by the same
 *    delay, the place unchanged and the velocity within 1e-9 m/s.
 * 3. The stone's drag-free flight from the launch by the engine's `projectileAt`
 *    is on the ground, and at the closed form's landing, `z0 + vz t` at the
 *    root of `y0 + vy t - g t^2 / 2 = 0`, within 1 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names repeated and delayed simulated events and their expected flight endpoint.
 * @evidence contracts/development/testing.md#behavioral-verification Repeats the same simulated object event, shifts its authored time and samples the engine's trajectory output at the resulting ground intersection.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's closed-form calculation for an ideal trajectory and the declared time shift. The expected endpoint is computed before reading the engine sample.
 */
export function test_archetype_siege_launch_seed(): void {
  const findings: string[] = [];
  for (const kind of AutoMovieArchetypeSiegeEngine.KINDS)
    for (const seed of [0, 5, 9]) {
      const engine: AutoMovieArchetype<
        AutoMovieArchetypeSiegeEngine.Affordance,
        AutoMovieArchetypeSiegeEngine.Dimension
      > = AutoMovieArchetypeSiegeEngine.create({ kind }, seed);
      const label: string = `${kind}@${seed}`;
      const thrown: siegeThrow.IThrow = siegeThrow.play(engine, 2);
      const again: siegeThrow.IThrow = siegeThrow.play(engine, 2);
      const late: siegeThrow.IThrow = siegeThrow.play(engine, 5);
      const a: AutoMovieArchetypeSiegeEngine.ILaunch = thrown.launch;
      if (
        thrown.second !== again.second ||
        JSON.stringify(a.origin) !== JSON.stringify(again.launch.origin) ||
        JSON.stringify(a.velocity) !== JSON.stringify(again.launch.velocity)
      )
        findings.push(`${label}: the same pin second gives another throw`);
      if (
        Math.abs(late.second - thrown.second - 3) > 1e-9 ||
        Math.hypot(
          late.launch.velocity.y - a.velocity.y,
          late.launch.velocity.z - a.velocity.z,
        ) > 1e-9
      )
        findings.push(`${label}: a later pin does not shift the throw whole`);
      const { y: y0, z: z0 } = a.origin;
      const { y: vy, z: vz } = a.velocity;
      const t: number = (vy + Math.sqrt(vy * vy + 2 * G * y0)) / G;
      const closed: number = z0 + vz * t;
      const landed: IAutoMovieProjectileState = AutoMovieEngineAir.prepareProjectile(
        {
            origin: a.origin,
            velocity: a.velocity,
            gravity: { x: 0, y: -G, z: 0 },
          },
      )(t);
      const z: number = landed.position.z;
      if (Math.abs(landed.position.y) > 0.001)
        findings.push(
          `${label}: the flight is not on the ground at the closed form's landing`,
        );
      if (Math.abs(z - closed) > 0.001)
        findings.push(
          `${label}: the flight lands at ${z}, not the closed form's ${closed}`,
        );
    }
  TestValidator.equals("a throw is the pin second's alone", findings, []);
}

/** Standard gravity, metres per second squared. */
const G: number = 9.80665;
