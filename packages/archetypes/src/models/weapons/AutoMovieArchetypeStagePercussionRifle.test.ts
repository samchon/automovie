import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { PERCUSSION_LOCK_SIZES } from "../../internal/firearm-geometry/PERCUSSION_LOCK_SIZES";
import { STAGE_PERCUSSION_RIFLE_PROFILE } from "../../internal/stage-prop-geometry/STAGE_PERCUSSION_RIFLE_PROFILE";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

const PART = AutoMovieArchetypeStagePercussionRifle.part();
const GUN = requireArchetypeFixture(
  compiler.model.compile(AutoMovieArchetypePart.model("percussion-rifle", AutoMovieArchetypePart.use(PART))),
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

test("seats the cap on the nipple's top, a centimetre ahead of the breech", (): void => {
  const socket = GUN.model.affordances.find((site) => site.id === "nipple")!
    .frame.translation;
  const { overall, barrel } = STAGE_PERCUSSION_RIFLE_PROFILE.sizes;
  assert.ok(
    Math.abs(archetypeExtent(READER, "y", pieceParts(GUN.model, "nipple")).high - socket.y) <= 1e-15,
  );
  assert.ok(Math.abs(socket.z - (overall - barrel + PERCUSSION_LOCK_SIZES.nippleAhead)) <= 1e-15);
});

test("starts the fore-stock under the barrel's rear, the barrel its length to the muzzle", (): void => {
  const barrelParts = pieceParts(GUN.model, "barrel");
  const foreStockParts = pieceParts(GUN.model, "fore-stock");
  const barrel = archetypeExtent(READER, "z", barrelParts);
  assert.ok(
    Math.abs(archetypeExtent(READER, "z", foreStockParts).low - barrel.low) <=
      1e-12,
  );
  assert.ok(Math.abs(barrel.size - STAGE_PERCUSSION_RIFLE_PROFILE.sizes.barrel) <= 1e-12);
  assert.ok(
    archetypeExtent(READER, "y", foreStockParts).high <
      archetypeExtent(READER, "y", barrelParts).high,
  );
  assertPartDualDetail({ rifle: PART });
});
