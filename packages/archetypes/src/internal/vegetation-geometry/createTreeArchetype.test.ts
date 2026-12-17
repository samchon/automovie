import type { IAutoMovieResult } from "@automovie/interface";

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeBandSweep } from "../test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createTreeArchetype } from "./createTreeArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

type Kind = "whiteOak" | "douglasFir";
type Tree = Extract<ReturnType<typeof createTreeArchetype>, IAutoMovieResult.ISuccess<unknown>>["value"];

const SOURCE: string = "USDA silvics, Spiecker 2021, Ishii and Wilson 2001, Hummel 2009";

function tree(kind: Kind, seed: number): Tree {
  return requireArchetypeFixture(createTreeArchetype({ kind }, seed));
}

/** The crown base as a share of the whole height: the trunk part's top. */
function crownBase(made: Tree): number {
  return archetypeExtent(made, "y", ["trunk"]).high / archetypeExtent(made, "y").high;
}

describe("createTreeArchetype", (): void => {
  test("draws height, stem diameter and crown base inside each species' band", (): void => {
    type Samples = Readonly<Record<Kind, ReturnType<typeof tree>>>;
    assert.deepEqual(
      archetypeBandSweep.measure(
        (
          [
            ["oak height", 24, 30, (samples: Samples): number => archetypeExtent(samples.whiteOak, "y").size],
            ["oak dbh", 0.91, 1.22, (samples: Samples): number => archetypeExtent(samples.whiteOak, "x", ["trunk"]).size],
            ["oak crown base", 0.5, 0.6, (samples: Samples): number => crownBase(samples.whiteOak)],
            ["fir height", 50.8, 61.6, (samples: Samples): number => archetypeExtent(samples.douglasFir, "y").size],
            ["fir dbh", 0.871, 1.535, (samples: Samples): number => archetypeExtent(samples.douglasFir, "x", ["trunk"]).size],
            ["fir crown base", 1 - 0.64, 1 - 0.45, (samples: Samples): number => crownBase(samples.douglasFir)],
          ] satisfies [string, number, number, (samples: Samples) => number][]
        ).map(([name, minimum, maximum, measure]) => ({ name, minimum, maximum, source: SOURCE, measure })),
        (seed: number): Samples => ({
          whiteOak: tree("whiteOak", seed),
          douglasFir: tree("douglasFir", seed),
        }),
      ),
      [],
    );
  });

  test("stands on the ground and offers its trunk at breast height on the bark", (): void => {
    for (const kind of ["whiteOak", "douglasFir"] satisfies Kind[]) {
      const made: Tree = tree(kind, 0);
      const contact = made.affordance("trunk").frame.translation;
      assert.ok(Math.abs(archetypeExtent(made, "y").low) <= 1e-9);
      assert.ok(Math.abs(contact.y - 4.5 * AutoMovieArchetypeUnits.FOOT) <= 1e-9);
      assert.ok(Math.abs(contact.z - archetypeExtent(made, "z", ["trunk"]).high) <= 1e-9);
    }
  });
});
