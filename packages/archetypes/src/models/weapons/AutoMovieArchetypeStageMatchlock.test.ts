import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { STAGE_MATCHLOCK_PROFILE } from "../../internal/stage-prop-geometry/STAGE_MATCHLOCK_PROFILE";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

const PART = AutoMovieArchetypeStageMatchlock.part();
const GUN = requireArchetypeFixture(
  compiler.model.compile(AutoMovieArchetypePart.model("matchlock", AutoMovieArchetypePart.use(PART))),
);
const READER = requireArchetypeFixture(
  compiler.model.prepare(GUN, { tables: ["extent"], sites: [] }),
);

function pieceParts(model: IAutoMovieModelPublication.IRest, piece: string): string[] {
  const matched = model.parts
    .filter(
      ({ id, name }) =>
        name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
    )
    .map(({ id }) => id);
  assert.ok(matched.length > 0, piece);
  return matched;
}

test("holds the match's burning end over the pan's footprint, above its socket", (): void => {
  const end = GUN.model.affordances.find((site) => site.id === "match")!.frame
    .translation;
  const pan = GUN.model.affordances.find((site) => site.id === "pan")!.frame
    .translation;
  const panParts = pieceParts(GUN.model, "pan");
  const across = archetypeExtent(READER, "x", panParts);
  const along = archetypeExtent(READER, "z", panParts);
  assert.ok(end.x >= across.low && end.x <= across.high);
  assert.ok(end.z >= along.low && end.z <= along.high);
  assert.ok(end.y > pan.y);
  assert.ok(Math.abs(pan.z - end.z) <= 1e-15);
});

test("starts the fore-stock under the barrel's rear, the barrel its length to the muzzle", (): void => {
  const barrelParts = pieceParts(GUN.model, "barrel");
  const foreStockParts = pieceParts(GUN.model, "fore-stock");
  const barrel = archetypeExtent(READER, "z", barrelParts);
  assert.ok(
    Math.abs(archetypeExtent(READER, "z", foreStockParts).low - barrel.low) <=
      1e-12,
  );
  assert.ok(Math.abs(barrel.size - STAGE_MATCHLOCK_PROFILE.sizes.barrel) <= 1e-12);
  assert.ok(
    archetypeExtent(READER, "y", foreStockParts).high <
      archetypeExtent(READER, "y", barrelParts).high,
  );
  assertPartDualDetail({ matchlock: PART });
});
