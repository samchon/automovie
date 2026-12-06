import {
  AutoMovieArchetypeSiegeEngine,
  type AutoMovieArchetype,
} from "@automovie/archetypes";
import { AutoMovieEngineModelValidation } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { archetypeExtent } from "../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { siegeThrow } from "../../../../tooling/test-runner/src/support/archetypes/siegeThrow";

/**
 * A siege engine's arm winds, swings and throws as its sources and its own
 * masses say.
 *
 * Scenarios, for each kind at four seeds:
 *
 * 1. The engine is its source's: a trebuchet Hansen's replica (long arm 5.85 m,
 *    short 1.2 m, axle 3.15 m, cocked 32 degrees, a 15 kg stone, Saimre's
 *    measurements), a mangonel Tarver's (a 16 ft beam at six to one, 12 ft
 *    uprights, a 2.5 kg stone).
 * 2. Winding the arm down by its cocked travel turns the winch by the ratio the
 *    other way, and every pose from cocked to the reach's end is an admitted
 *    model.
 * 3. A trebuchet's counterweight stays plumb (within 0.5 degree) at the cocked
 *    travel, level, straight up and the release.
 * 4. Played by the prop law, after the pin's second the arm rises monotonically
 *    from its cocked travel to the release, which it reaches at `launch:arm`.
 * 5. The stone leaves at the pouch's velocity: the arm's rate there, read off the
 *    played swing by a central difference, times the long arm, square to the
 *    arm, within the difference's 1e-3 m/s; and from the pouch's place at that
 *    travel.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two scenic mechanism layouts, articulated geometry, suspended body orientation and simulated event frame.
 * @evidence contracts/development/testing.md#behavioral-verification Builds both public scenery variants and reads part poses and local contacts under articulation. Samples the animation and the resulting event to check the suspended body's pose and event attachment.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's recorded dimensions and an independent finite-difference observation of the posed scene attachment. The measured frame provides the event origin reference.
 */
export function test_archetype_siege_trebuchet(): void {
  const findings: string[] = [];
  function close(a: number, b: number, tolerance: number = 1e-9): boolean {
    return Math.abs(a - b) <= tolerance;
  }
  const FT: number = 0.3048;
  const t: Readonly<
    Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
  > = AutoMovieArchetypeSiegeEngine.create({ kind: "trebuchet" }, 1).dimensions;
  for (const [name, expected] of [
    ["armLength", 5.85],
    ["shortArm", 1.2],
    ["axleHeight", 3.15],
    ["cocked", 32],
    ["projectile", 15],
  ] as const)
    if (!close(t[name]!, expected))
      findings.push(`trebuchet ${name} is ${t[name]}, not ${expected}`);
  const m: Readonly<
    Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
  > = AutoMovieArchetypeSiegeEngine.create({ kind: "mangonel" }, 1).dimensions;
  for (const [name, expected] of [
    ["armLength", (16 * FT * 6) / 7],
    ["shortArm", (16 * FT) / 7],
    ["axleHeight", 12 * FT],
    ["projectile", 2.5],
  ] as const)
    if (!close(m[name]!, expected))
      findings.push(`mangonel ${name} is ${m[name]}, not ${expected}`);
  for (const kind of AutoMovieArchetypeSiegeEngine.KINDS)
    for (const seed of [0, 3, 7, 12]) {
      const engine: AutoMovieArchetype<
        AutoMovieArchetypeSiegeEngine.Affordance,
        AutoMovieArchetypeSiegeEngine.Dimension
      > = AutoMovieArchetypeSiegeEngine.create({ kind }, seed);
      const d: Readonly<
        Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
      > = engine.dimensions;
      const label: string = `${kind}@${seed}`;
      const cocked: AutoMovieArchetype<
        AutoMovieArchetypeSiegeEngine.Affordance,
        AutoMovieArchetypeSiegeEngine.Dimension
      > = engine.articulate({ arm: -d.cocked! });
      if (!close(cocked.travel("winch"), d.winchRatio! * d.cocked!, 1e-6))
        findings.push(
          `${label}: the winch turns ${cocked.travel("winch")}, not the ratio times the cocked travel`,
        );
      for (const arm of [-d.cocked!, 0, 90, d.release!, d.reach!]) {
        const posed: AutoMovieArchetype<
          AutoMovieArchetypeSiegeEngine.Affordance,
          AutoMovieArchetypeSiegeEngine.Dimension
        > = engine.articulate({ arm });
        if (!AutoMovieEngineModelValidation.validateModel({ model: posed }).success)
          findings.push(`${label}: the arm at ${arm} is refused`);
        if (kind === "trebuchet") {
          const tilt: number =
            posed.travel("arm") + posed.travel("counterweight");
          if (
            Math.abs(tilt) > 0.5 ||
            !(archetypeExtent(posed, "x", ["counterweight"]).size > 0)
          )
            findings.push(
              `${label}: the counterweight tilts ${tilt} degrees at ${arm}`,
            );
        }
      }
      const shot: siegeThrow.IThrow = siegeThrow.play(engine, 1);
      let last: number = -Infinity;
      for (let k: number = 0; k <= 50; k++) {
        const second: number = 1 + ((shot.second - 1) * k) / 50;
        const arm: number = shot.arm(second);
        if (arm < last - 1e-9)
          findings.push(
            `${label}: the arm falls back before release at ${second}`,
          );
        last = arm;
      }
      if (
        !close(shot.arm(1), -d.cocked!, 1e-6) ||
        !close(shot.arm(shot.second), d.release!, 1e-6)
      )
        findings.push(
          `${label}: the swing runs from ${shot.arm(1)} to ${shot.arm(shot.second)}`,
        );
      const step: number = 1e-6;
      const rate: number =
        ((shot.arm(shot.second + step) - shot.arm(shot.second - step)) /
          (2 * step)) *
        (Math.PI / 180);
      const a: number = (d.release! * Math.PI) / 180;
      const expected: IAutoMovieVector3 = {
        x: 0,
        y: rate * d.armLength! * Math.cos(a),
        z: -rate * d.armLength! * Math.sin(a),
      };
      if (
        Math.hypot(
          shot.launch.velocity.y - expected.y,
          shot.launch.velocity.z - expected.z,
        ) > 1e-3
      )
        findings.push(
          `${label}: the stone leaves at ${JSON.stringify(shot.launch.velocity)}, not the pouch's ${JSON.stringify(expected)}`,
        );
      const pouch: IAutoMovieVector3 = engine
        .articulate({ arm: d.release! })
        .affordance("pouch").frame.translation;
      if (
        Math.hypot(
          pouch.x - shot.launch.origin.x,
          pouch.y - shot.launch.origin.y,
          pouch.z - shot.launch.origin.z,
        ) > 1e-9
      )
        findings.push(`${label}: the stone does not leave from the pouch`);
    }
  TestValidator.equals(
    "a siege engine winds, swings and throws by its own masses",
    findings,
    [],
  );
}
