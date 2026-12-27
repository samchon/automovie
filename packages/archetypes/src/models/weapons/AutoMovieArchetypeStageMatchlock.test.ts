import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
const GUN = requireArchetypeFixture(
  compiler.model.compile(
    AutoMovieArchetypeStageMatchlock.create({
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

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("matchlock-part", root)));
  const make = (params?: AutoMovieArchetypeStageMatchlock.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeStageMatchlock.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("matchlock-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ cockTravel: 55, length: 1.5 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
