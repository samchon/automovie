import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeSpringboard } from "./AutoMovieArchetypeSpringboard";

const location = { file: "src/models/gym/AutoMovieArchetypeSpringboard.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.springboard;
/** An author's own short, low board on three rows of four springs. */
const junior = {
  length: 0.9, width: 0.5, height: 0.15, front: 0.04, crest: 0.6, arch: 0.02,
  deck: 0.02, base: 0.01, baseLength: 0.7, spring: 0.05, mass: 14,
  springs: 4, rows: [0.6, 0.8, 1], press: 6,
} as const;

describe("AutoMovieArchetypeSpringboard", (): void => {
  test("rises from its run-up edge to a level crest where the feet land", (): void => {
    for (const [params, seed, springs] of [[gym, 1, 6], [junior, undefined, 12]] as const) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeSpringboard.create({ location, ...params }, seed),
      );
      const size = model.dimensions as Record<string, number>;
      const board = archetypeExtent(reader, "y", ["board"]);
      assertNear(board.low, size.front! - size.deck!, "the run-up edge's underside");
      assert.ok(Math.abs(board.high - size.height!) < 1e-3, "the top's height");
      assertNear(archetypeExtent(reader, "z", ["board"]).size, size.length!, "length");
      assertNear(archetypeExtent(reader, "x", ["board"]).size, size.width!, "width");
      assertNear(archetypeExtent(reader, "y", ["base"]).low, 0, "the base on the floor");
      assertNear(archetypeExtent(reader, "z", ["base"]).high, size.length! / 2, "the base under the far end");
      assertNear(archetypeExtent(reader, "z", ["base"]).size, size.baseLength!, "the base's length");
      assertNear(site("surface").y, size.height!, "landing height");
      assertNear(site("surface").z, size.crest! - size.length! / 2, "landing at the crest");
      assertNear(affordance("surface").depth!, 2 * (size.length! - size.crest!), "the level run");
      assert.equal(model.spans.length, springs);
    }
  });

  test("turns down about its run-up edge as far as stated and stays above its base", (): void => {
    const { reader, site } = prepareArchetype(AutoMovieArchetypeSpringboard.create({ location, ...junior }));
    const angle = 6 * Math.PI / 180;
    const pressed = site("surface", { press: [6] });
    assertNear(pressed.y, 0.04 + 0.11 * Math.cos(angle) - 0.6 * Math.sin(angle), "the crest goes down");
    const rest = archetypeExtent(reader, "y", ["base"]);
    assert.deepEqual(archetypeExtent(reader, "y", ["base"], { press: [6] }), rest);
    assert.ok(archetypeExtent(reader, "y", ["board"], { press: [6] }).low > rest.high, "over the base");
  });

  test("refuses a deck thicker than its edge is high and a crest past the end", (): void => {
    const create = (params: Partial<AutoMovieArchetypeSpringboard.IParams>) =>
      AutoMovieArchetypeSpringboard.create({ location, ...junior, ...params });
    assertArchetypeRefused(create({ deck: 0.05 }), /board reaches .* below/);
    assertArchetypeRefused(create({ press: 11 }), /board \w+ .* with press at/);
    assertArchetypeRefused(create({ crest: 1 }), /reaches its height within its length/);
  });
});
