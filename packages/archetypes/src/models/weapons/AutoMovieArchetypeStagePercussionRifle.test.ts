import { PERCUSSION_LOCK_SIZES } from "../../internal/firearm-geometry/PERCUSSION_LOCK_SIZES";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
const GUN = requireArchetypeFixture(
  compiler.model.compile(
    AutoMovieArchetypeStagePercussionRifle.create({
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
  assert.ok(Math.abs(socket.z - (length - barrel + PERCUSSION_LOCK_SIZES.nippleAhead)) <= 1e-15);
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

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("percussion-part", root)));
  const make = (params?: AutoMovieArchetypeStagePercussionRifle.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeStagePercussionRifle.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("percussion-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ cap: true }),
      () => make({ cap: false, cockTravel: 70 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
