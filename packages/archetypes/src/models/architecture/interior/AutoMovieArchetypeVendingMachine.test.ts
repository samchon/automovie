import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { MACHINE_INPUTS } from "../../../executable/cases/internal/MACHINE_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

const location = {
  file: "src/models/architecture/interior/AutoMovieArchetypeVendingMachine.test.ts",
  line: 10,
  column: 18,
} as const;

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-9,
    `${label}: ${got}, ${wanted} expected`,
  );
}

test("stands each Crane Merchant at its brochure's width, 1830 mm height and 813 mm depth, faced front and side", (): void => {
  for (const [model, width] of [
    ["Merchant 4", 0.895],
    ["Merchant 6", 1.18],
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeVendingMachine.create(
          { location, model, mass: MACHINE_INPUTS.vendingMachine.mass },
          2,
        ),
      ),
    );
    const machine = publication.model;
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent"],
        sites: machine.affordances.map(({ id }) => id),
      }),
    );
    const x = archetypeExtent(reader, "x");
    const y = archetypeExtent(reader, "y");
    const z = archetypeExtent(reader, "z");
    near(x.size, width, `${model} width`);
    near(y.low, 0, `${model} on the floor`);
    near(y.size, 1.83, `${model} height`);
    near(z.size, 0.813, `${model} depth`);
    const front = machine.affordances.find(({ id }) => id === "front")!;
    near(front.frame.translation.z, z.high, `${model} front on the face`);
    near(front.width!, x.size, `${model} front width`);
    near(front.depth!, y.size, `${model} front height`);
    const side = machine.affordances.find(({ id }) => id === "side")!;
    near(side.frame.translation.x, x.high, `${model} side on the flank`);
    near(side.width!, z.size, `${model} side width`);
    near(side.depth!, y.size, `${model} side height`);
  }
});
