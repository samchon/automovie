import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

const compiler = new AutoMovieCompiler();
const GUN = requireArchetypeFixture(
  compiler.model.compile(
    AutoMovieArchetypeStagePercussionRifle.create({
      location: {
        file: "src/models/weapons/AutoMovieArchetypeStagePercussionRifle.test.ts",
        line: 12,
        column: 5,
      },
    }),
  ),
);
const READER = requireArchetypeFixture(
  compiler.model.prepare(GUN, { tables: ["extent"], sites: [] }),
);

test("seats the cap on the nipple's top, a centimetre ahead of the breech", (): void => {
  const socket = GUN.model.affordances.find((site) => site.id === "nipple")!
    .frame.translation;
  const { length, barrel } = GUN.model.dimensions;
  assert.ok(length !== undefined && barrel !== undefined);
  assert.ok(
    Math.abs(archetypeExtent(READER, "y", ["nipple"]).high - socket.y) <= 1e-15,
  );
  assert.ok(Math.abs(socket.z - (length - barrel + 0.01)) <= 1e-15);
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
