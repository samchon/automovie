import {
  AutoMovieArchetypeHolster,
  AutoMovieArchetypeSword,
  AutoMovieArchetypeUnits,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

import { archetypeBandSweep } from "../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";

/**
 * Every carrier kind stays inside its cited dimensions for every seed, measured
 * on the produced thing, and a scabbard made to fit a drawn sword holds it.
 *
 * Scenarios:
 *
 * 1. Over 200 seeds, inside the band and spanning at least 80 % of it: a holster's
 *    mouth 1.5 in below to 1.5 in above its belt line; a scabbard 0.621 m (a
 *    katana's shortest blade) to 1.055 m (a rapier's) and a sheath 0.193 to
 *    0.375 m from tip to mouth; a quiver 18 to 22.5 in deep and 0.62 to 0.68
 *    kg.
 * 2. For ten seeds of each blade a scabbard or a sheath is made to, the four read
 *    swords and the sabre, katana, rapier, dagger and knife: one made to that
 *    blade, at its read size or at the drawn blade's size with Wulflund's fit,
 *    is admitted, is longer than the blade and its throat wider than the blade
 *    at its guard.
 * 3. A scabbard's `mouth` is the top of its throat.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the carrying props, attachment heights, measured capacity dimensions and fit cases.
 * @evidence contracts/development/testing.md#behavioral-verification Builds all carrier forms, measures their contact frames and tests actual scene props against the corresponding carrier dimensions. The opening is compared to the measured carrying shell.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's literal maker dimensions and weights. A carrying space must exceed the length and width of the fitted scene prop.
 */
export function test_archetype_weapon_carriers_bands(): void {
  function row(
    name: string,
    minimum: number,
    maximum: number,
    source: string,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return { name, minimum, maximum, source, measure };
  }
  const findings: string[] = archetypeBandSweep([
    row(
      "holster ride",
      -1.5 * AutoMovieArchetypeUnits.INCH,
      1.5 * AutoMovieArchetypeUnits.INCH,
      "Safariland ride heights",
      (seed: number): number =>
        AutoMovieArchetypeHolster.create({}, seed).affordance("socket").frame
          .translation.y,
    ),
    row(
      "scabbard length",
      0.606 + 0.015,
      1.04 + 0.015,
      FIT,
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeHolster.create({ kind: "scabbard" }, seed),
          "y",
        ).size,
    ),
    row(
      "sheath length",
      0.178 + 0.015,
      0.36 + 0.015,
      FIT,
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeHolster.create({ kind: "sheath" }, seed),
          "y",
        ).size,
    ),
    row(
      "quiver depth",
      18 * AutoMovieArchetypeUnits.INCH,
      22.5 * AutoMovieArchetypeUnits.INCH,
      "back quivers, 18 to 22.5 in",
      (seed: number): number =>
        AutoMovieArchetypeHolster.create({ kind: "quiver" }, seed).affordance(
          "socket",
        ).frame.translation.y,
    ),
    row(
      "quiver mass",
      0.62,
      1.5 * AutoMovieArchetypeUnits.POUND,
      "20 in back quivers",
      (seed: number): number =>
        AutoMovieArchetypeHolster.create({ kind: "quiver" }, seed).body.mass,
    ),
  ]);

  // 2. A scabbard or a sheath made to a blade holds it: a read sword's at its own size, a banded kind's at the drawn blade's with the fit.
  const fits: readonly IFit[] = [
    [
      { kind: "longsword", model: "crecy" },
      { kind: "scabbard", blade: "crecy" },
    ],
    [
      { kind: "longsword", model: "regent" },
      { kind: "scabbard", blade: "regent" },
    ],
    [
      { kind: "armingSword", model: "knight" },
      { kind: "scabbard", blade: "knight" },
    ],
    [
      { kind: "armingSword", model: "poitiers" },
      { kind: "scabbard", blade: "poitiers" },
    ],
    [{ kind: "sabre" }, { kind: "scabbard", blade: "sabre" }],
    [{ kind: "katana" }, { kind: "scabbard", blade: "katana" }],
    [{ kind: "rapier" }, { kind: "scabbard", blade: "rapier" }],
    [{ kind: "dagger" }, { kind: "sheath", blade: "dagger" }],
    [{ kind: "knife" }, { kind: "sheath", blade: "knife" }],
  ];
  for (const [drawn, made] of fits)
    for (let seed: number = 0; seed < 10; seed++) {
      const sword: string = drawn.kind;
      const carrier: string = made.kind;
      const blade: ReturnType<typeof AutoMovieArchetypeSword.create> =
        AutoMovieArchetypeSword.create(drawn, seed);
      const length: number = blade.dimensions.bladeLength!;
      const width: number = blade.dimensions.bladeWidth!;
      let fitted: ReturnType<typeof AutoMovieArchetypeHolster.create>;
      try {
        fitted = AutoMovieArchetypeHolster.create(
          drawn.model === undefined
            ? { ...made, length: length + 0.015, width: width + 0.02 }
            : made,
          seed,
        );
      } catch (error) {
        findings.push(
          `${sword}@${seed}: no ${carrier} fits it (${error instanceof Error ? error.message : String(error)})`,
        );
        continue;
      }
      if (
        !(archetypeExtent(fitted, "y").size > length) ||
        !(archetypeExtent(fitted, "z", ["throat"]).size > width)
      )
        findings.push(`${sword}@${seed}: its ${carrier} does not hold it`);
    }

  for (const kind of ["scabbard", "sheath"] as const)
    for (const seed of [0, 1, 2]) {
      const scabbard: ReturnType<typeof AutoMovieArchetypeHolster.create> =
        AutoMovieArchetypeHolster.create({ kind }, seed);
      if (
        Math.abs(
          scabbard.affordance("mouth").frame.translation.y -
            archetypeExtent(scabbard, "y", ["throat"]).high,
        ) > 1e-9
      )
        findings.push(`${kind}@${seed}: the mouth is off the throat's top`);
    }
  TestValidator.equals("the carriers stay in their cited bands", findings, []);
}

/** Wulflund's rule of fit for a scabbard. */
const FIT: string = "Wulflund, 1.5 cm longer and 2 cm wider than the blade";

/** A drawn sword and the carrier made to its blade. */
type IFit = readonly [
  AutoMovieArchetypeSword.IParams,
  (
    | AutoMovieArchetypeHolster.IScabbardParams
    | AutoMovieArchetypeHolster.ISheathParams
  ),
];
