import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import {
  AutoMovieArchetypeProjectile,
  AutoMovieArchetypeUnits,
} from "../index";

test("projectiles stay inside their cited sizes for every seed", (): void => {
  function row(
    name: string,
    minimum: number,
    maximum: number,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return {
      name,
      minimum,
      maximum,
      source: "the cited records",
      measure,
    };
  }
  function ball(
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeProjectile.create> {
    return AutoMovieArchetypeProjectile.create({ kind: "ball" }, seed);
  }
  function arrow(
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeProjectile.create> {
    return AutoMovieArchetypeProjectile.create({ kind: "arrow" }, seed);
  }
  const findings: string[] = archetypeBandSweep([
    row(
      "ball diameter",
      0.66 * AutoMovieArchetypeUnits.INCH,
      0.72 * AutoMovieArchetypeUnits.INCH,
      (s: number): number => archetypeExtent(ball(s), "x").size,
    ),
    row(
      "ball pinch",
      0.66 * AutoMovieArchetypeUnits.INCH,
      0.72 * AutoMovieArchetypeUnits.INCH,
      (s: number): number => ball(s).affordance("body").aperture!,
    ),
    row(
      "ball mass",
      AutoMovieArchetypeUnits.POUND / 14,
      AutoMovieArchetypeUnits.POUND / 14,
      (s: number): number => ball(s).body.mass,
    ),
    row(
      "arrow length",
      0.715,
      0.854,
      (s: number): number => archetypeExtent(arrow(s), "y").size,
    ),
    row(
      "arrow shaft",
      0.011,
      0.013,
      (s: number): number => arrow(s).affordance("shaft").aperture!,
    ),
    row("arrow mass", 0.05, 0.0625, (s: number): number => arrow(s).body.mass),
    row(
      "bolt length",
      0.36,
      0.437,
      (s: number): number =>
        archetypeExtent(
          AutoMovieArchetypeProjectile.create({ kind: "bolt" }, s),
          "y",
        ).size,
    ),
    row(
      "bolt shaft",
      0.0136,
      0.0136,
      (s: number): number =>
        AutoMovieArchetypeProjectile.create({ kind: "bolt" }, s).affordance(
          "shaft",
        ).aperture!,
    ),
    row(
      "bolt mass",
      Math.PI * 0.0068 * 0.0068 * (0.36 - 0.077) * 680 +
        ((0.0136 * 0.0136 * 0.077) / 3) * 7850,
      0.074,
      (s: number): number =>
        AutoMovieArchetypeProjectile.create({ kind: "bolt" }, s).body.mass,
    ),
    row(
      "grenade body",
      2.5 * AutoMovieArchetypeUnits.INCH,
      2.5 * AutoMovieArchetypeUnits.INCH,
      (s: number): number =>
        archetypeExtent(
          AutoMovieArchetypeProjectile.create({ kind: "grenade" }, s),
          "x",
        ).size,
    ),
    row(
      "grenade length",
      3.53 * AutoMovieArchetypeUnits.INCH,
      3.53 * AutoMovieArchetypeUnits.INCH,
      (s: number): number =>
        archetypeExtent(
          AutoMovieArchetypeProjectile.create({ kind: "grenade" }, s),
          "y",
        ).size,
    ),
    row(
      "grenade mass",
      14 * AutoMovieArchetypeUnits.OUNCE,
      14 * AutoMovieArchetypeUnits.OUNCE,
      (s: number): number =>
        AutoMovieArchetypeProjectile.create({ kind: "grenade" }, s).body.mass,
    ),
    row(
      "shot diameter",
      3.58 * AutoMovieArchetypeUnits.INCH,
      4.52 * AutoMovieArchetypeUnits.INCH,
      (s: number): number =>
        archetypeExtent(
          AutoMovieArchetypeProjectile.create({ kind: "roundShot" }, s),
          "x",
        ).size,
    ),
  ]);
  for (const seed of [0, 1, 2]) {
    for (const kind of ["ball", "roundShot"] as const)
      if (
        !(
          Math.abs(
            archetypeExtent(
              AutoMovieArchetypeProjectile.create({ kind }, seed),
              "y",
            ).low,
          ) <= 1e-12
        )
      )
        findings.push(`${kind}@${seed}: off the floor`);
    for (const kind of ["arrow", "bolt"] as const) {
      const shaft: ReturnType<typeof AutoMovieArchetypeProjectile.create> =
        AutoMovieArchetypeProjectile.create({ kind }, seed);
      if (
        !(
          Math.abs(shaft.affordance("nock").frame.translation.y) <= 1e-12 &&
          Math.abs(
            shaft.affordance("tip").frame.translation.y -
              archetypeExtent(shaft, "y").high,
          ) <= 1e-12
        )
      )
        findings.push(`${kind}@${seed}: the nock or the tip is off its end`);
    }
  }
  for (const [model, diameter, pounds] of [
    ["sixPounder", 3.58, 6.1],
    ["twelvePounder", 4.52, 12.3],
  ] as const) {
    const shot: ReturnType<typeof AutoMovieArchetypeProjectile.create> =
      AutoMovieArchetypeProjectile.create({ kind: "roundShot", model }, 1);
    if (
      !(
        Math.abs(
          archetypeExtent(shot, "x").size -
            diameter * AutoMovieArchetypeUnits.INCH,
        ) <= 1e-12 &&
        Math.abs(shot.body.mass - pounds * AutoMovieArchetypeUnits.POUND) <=
          1e-12
      )
    )
      findings.push(
        `the ${model}'s shot is not ${diameter} in and ${pounds} lb`,
      );
  }
  assert.deepEqual(findings, [], "projectiles stay in their cited bands");
});
