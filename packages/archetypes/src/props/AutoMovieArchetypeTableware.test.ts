import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeTableware } from "../index";

test("tableware stays inside its cited dimensions for every seed", (): void => {
  /** IKEA's 365+ plates as their pages give them. */
  const IKEA_365: string = "IKEA 365+ side plate, plate and serving plates";

  /**
   * The platters read: IKEA's 27 by 15 by 3 cm, Rosenthal's Heritage Midas 33.20
   * by 21.20 by 3.80 cm, Thomas's Loft 33.80 by 24.00 by 3.10 cm.
   */
  const PLATTERS: string =
    "IKEA 365+ serving plate, Rosenthal Heritage Midas and Thomas Loft platters";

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
      "plate diameter",
      0.2,
      0.27,
      IKEA_365,
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeTableware.create({ kind: "plate" }, seed),
          "x",
        ).size,
    ),
    row(
      "plate face height",
      0.02,
      0.03,
      IKEA_365,
      (seed: number): number =>
        AutoMovieArchetypeTableware.create({ kind: "plate" }, seed).affordance(
          "top",
        ).frame.translation.y,
    ),
    row(
      "platter length",
      0.27,
      0.338,
      PLATTERS,
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeTableware.create({ kind: "platter" }, seed),
          "x",
        ).size,
    ),
    row(
      "platter width",
      0.15,
      0.24,
      PLATTERS,
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeTableware.create({ kind: "platter" }, seed),
          "z",
        ).size,
    ),
    row(
      "platter face height",
      0.03,
      0.038,
      PLATTERS,
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeTableware.create({ kind: "platter" }, seed),
          "y",
        ).high,
    ),
    row(
      "saucer diameter",
      0.12,
      0.12,
      "Rosenthal Sonetto saucer",
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeTableware.create({ kind: "saucer" }, seed),
          "x",
        ).size,
    ),
    row(
      "saucer height",
      0.014,
      0.014,
      "Rosenthal Sonetto saucer",
      (seed: number): number =>
        archetypeExtent(
          AutoMovieArchetypeTableware.create({ kind: "saucer" }, seed),
          "y",
        ).size,
    ),
  ]);
  for (const seed of [0, 1, 2]) {
    const plate: ReturnType<typeof AutoMovieArchetypeTableware.create> =
      AutoMovieArchetypeTableware.create({ kind: "plate" }, seed);
    const left: ReturnType<typeof plate.affordance> =
      plate.affordance("leftRim");
    const right: ReturnType<typeof plate.affordance> =
      plate.affordance("rightRim");
    if (
      Math.abs(
        left.frame.translation.x -
          right.frame.translation.x -
          archetypeExtent(plate, "x").size,
      ) > 1e-9 ||
      Math.abs(left.aperture! - archetypeExtent(plate, "y").size) > 1e-9
    )
      findings.push(`plate@${seed}: the rim pinches are off its edges`);
  }
  assert.deepEqual(findings, [], "tableware stays in its cited bands");
});
