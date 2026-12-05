import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeTree, AutoMovieArchetypeUnits } from "../index";

test("keeps tree dimensions, mass, support and bole within their cited bands", (): void => {
  function tree(
    kind: "whiteOak" | "douglasFir",
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeTree.create> {
    return AutoMovieArchetypeTree.create({ kind }, seed);
  }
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
      source: "USDA silvics, Spiecker 2021, Ishii and Wilson 2001, Hummel 2009",
      measure,
    };
  }
  function share(
    made: ReturnType<typeof AutoMovieArchetypeTree.create>,
  ): number {
    return (
      archetypeExtent(made, "y", ["trunk"]).high /
      archetypeExtent(made, "y").high
    );
  }
  const findings: string[] = archetypeBandSweep([
    row(
      "oak height",
      24,
      30,
      (s: number): number => archetypeExtent(tree("whiteOak", s), "y").size,
    ),
    row(
      "oak dbh",
      0.91,
      1.22,
      (s: number): number =>
        archetypeExtent(tree("whiteOak", s), "x", ["trunk"]).size,
    ),
    row("oak crown base", 0.5, 0.6, (s: number): number =>
      share(tree("whiteOak", s)),
    ),
    row(
      "fir height",
      50.8,
      61.6,
      (s: number): number => archetypeExtent(tree("douglasFir", s), "y").size,
    ),
    row(
      "fir dbh",
      0.871,
      1.535,
      (s: number): number =>
        archetypeExtent(tree("douglasFir", s), "x", ["trunk"]).size,
    ),
    row("fir crown base", 1 - 0.64, 1 - 0.45, (s: number): number =>
      share(tree("douglasFir", s)),
    ),
  ]);
  const READ = {
    whiteOak: {
      b: [-2.0127, 2.4342],
      wood: [-0.3065, -5.424],
      bark: [-2.0129, -1.6805],
      moisture: [0.64, 0.78],
    },
    douglasFir: {
      b: [-2.2304, 2.4435],
      wood: [-0.3737, -1.8055],
      bark: [-2.098, -1.1432],
      moisture: [0.37, 1.15],
    },
  } as const;
  for (const seed of [0, 1, 2])
    for (const kind of ["whiteOak", "douglasFir"] as const) {
      const made: ReturnType<typeof AutoMovieArchetypeTree.create> = tree(
        kind,
        seed,
      );
      const read: (typeof READ)[typeof kind] = READ[kind];
      const dbh: number =
        made.dimensions.dbh! / AutoMovieArchetypeUnits.CENTIMETRE;
      const moisture: number = made.dimensions.moisture!;
      const mass: number =
        Math.exp(read.b[0] + read.b[1] * Math.log(dbh)) * (1 + moisture);
      const trunk: number =
        Math.exp(read.wood[0] + read.wood[1] / dbh) +
        Math.exp(read.bark[0] + read.bark[1] / dbh);
      const base: number = archetypeExtent(made, "y", ["trunk"]).high;
      const top: number = archetypeExtent(made, "y").high;
      const balance: number =
        trunk * (base / 2) + (1 - trunk) * ((base + top) / 2);
      const contact: ReturnType<typeof made.affordance> =
        made.affordance("trunk");
      if (
        !(moisture >= read.moisture[0] && moisture <= read.moisture[1]) ||
        Math.abs(made.body.mass - mass) > 1e-6 * mass ||
        made.body.centerOfMass === null ||
        Math.abs(made.body.centerOfMass.y - balance) > 1e-6 * top ||
        Math.abs(
          contact.frame.translation.y - 4.5 * AutoMovieArchetypeUnits.FOOT,
        ) > 1e-9 ||
        Math.abs(
          contact.frame.translation.z -
            archetypeExtent(made, "z", ["trunk"]).high,
        ) > 1e-9 ||
        Math.abs(archetypeExtent(made, "y").low) > 1e-9
      )
        findings.push(
          `${kind}@${seed}: its mass, balance, contact or footing is off`,
        );
    }
  assert.deepEqual(findings, [], "the trees stay as their sources give them");
});
