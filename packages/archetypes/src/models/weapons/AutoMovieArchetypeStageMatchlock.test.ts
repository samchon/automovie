import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

const compiler = new AutoMovieCompiler();
const GUN = requireArchetypeFixture(
  compiler.model.compile(
    AutoMovieArchetypeStageMatchlock.create({
      location: {
        file: "src/models/weapons/AutoMovieArchetypeStageMatchlock.test.ts",
        line: 12,
        column: 5,
      },
    }),
  ),
);
const READER = requireArchetypeFixture(
  compiler.model.prepare(GUN, { tables: ["extent"], sites: [] }),
);

test("holds the match's burning end over the pan's footprint, above its socket", (): void => {
  const end = GUN.model.affordances.find((site) => site.id === "match")!.frame
    .translation;
  const pan = GUN.model.affordances.find((site) => site.id === "pan")!.frame
    .translation;
  const across = archetypeExtent(READER, "x", ["pan"]);
  const along = archetypeExtent(READER, "z", ["pan"]);
  assert.ok(end.x >= across.low && end.x <= across.high);
  assert.ok(end.z >= along.low && end.z <= along.high);
  assert.ok(end.y > pan.y);
  assert.ok(Math.abs(pan.z - end.z) <= 1e-15);
});

test("starts the fore-stock under the barrel's rear, the barrel its length to the muzzle", (): void => {
  const barrel = archetypeExtent(READER, "z", ["barrel"]);
  assert.ok(
    Math.abs(archetypeExtent(READER, "z", ["fore-stock"]).low - barrel.low) <=
      1e-12,
  );
  assert.ok(Math.abs(barrel.size - GUN.model.dimensions.barrel!) <= 1e-12);
  assert.ok(
    archetypeExtent(READER, "y", ["fore-stock"]).high <
      archetypeExtent(READER, "y", ["barrel"]).high,
  );
});
