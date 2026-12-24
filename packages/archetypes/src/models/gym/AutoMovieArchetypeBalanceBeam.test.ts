import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBalanceBeam } from "./AutoMovieArchetypeBalanceBeam";

const location = { file: "src/models/gym/AutoMovieArchetypeBalanceBeam.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.balanceBeam;
/** An author's own low, short beam for beginners. */
const floor = {
  length: 3, height: 0.4, width: 0.12, sectionWidth: 0.15, sectionDepth: 0.12, mass: 40,
  padding: 0.015, stands: 1.8, baseWidth: 0.6, baseHeight: 0.05, baseDepth: 0.15,
  postWidth: 0.1, postDepth: 0.11, brace: 0.03,
} as const;

describe("AutoMovieArchetypeBalanceBeam", (): void => {
  test("closes either end with a pad of the beam's own section, within its length", (): void => {
    for (const [params, seed] of [[gym, 1], [floor, undefined]] as const) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeBalanceBeam.create({ location, ...params }, seed),
      );
      const size = model.dimensions as Record<string, number>;
      const beam = archetypeExtent(reader, "z", ["beam"]);
      const front = archetypeExtent(reader, "z", ["pad-front"]);
      const back = archetypeExtent(reader, "z", ["pad-back"]);
      assertNear(front.low, beam.high, "the front pad meets the beam");
      assertNear(back.high, beam.low, "the back pad meets the beam");
      assertNear(front.size, size.padding!, "padding");
      assertNear(front.high - back.low, size.length!, "the whole length");
      for (const axis of ["x", "y"] as const)
        assertNear(
          archetypeExtent(reader, axis, ["pad-front"]).size,
          archetypeExtent(reader, axis, ["beam"]).size,
          `the pad's section along ${axis}`,
        );
      assertNear(site("surface").y, size.height!, "the walked top");
      assertNear(affordance("surface").width!, size.width!, "its width");
    }
  });

  test("stands an author's own beam on braced stands of the stated sizes", (): void => {
    const { model, reader } = prepareArchetype(AutoMovieArchetypeBalanceBeam.create({ location, ...floor }));
    const size = model.dimensions as Record<string, number>;
    for (const [key, value] of Object.entries(floor)) assertNear(size[key]!, value, key);
    for (const [name, sign] of [["front", 1], ["back", -1]] as const) {
      const foot = [`foot-${name}`];
      const along = archetypeExtent(reader, "z", foot);
      assertNear((along.low + along.high) / 2, sign * 0.9, `${name} stand's place`);
      assertNear(archetypeExtent(reader, "x", foot).size, 0.6, `${name} base width`);
      assertNear(archetypeExtent(reader, "y", foot).low, 0, `${name} base on the floor`);
      assertNear(archetypeExtent(reader, "y", foot).high, 0.05, `${name} base height`);
      const post = archetypeExtent(reader, "y", [`stand-${name}`]);
      assertNear(post.high, archetypeExtent(reader, "y", ["beam"]).low, `${name} post under the beam`);
      const left = archetypeExtent(reader, "x", [`brace-${name}-left`]);
      const right = archetypeExtent(reader, "x", [`brace-${name}-right`]);
      assertNear(left.low, -right.high, `${name} braces are alike`);
      assert.ok(left.high <= 0.3, `the ${name} brace starts on its base: ${left.high}`);
    }
  });

  test("refuses stands beyond the beam's length, a post beyond its base and a brace too thick for its post", (): void => {
    const create = (params: Partial<AutoMovieArchetypeBalanceBeam.IParams>) =>
      AutoMovieArchetypeBalanceBeam.create({ location, ...floor, ...params });
    assertArchetypeRefused(create({ stands: 2.9 }), /The stands stay under the beam's length/);
    assertArchetypeRefused(create({ postWidth: 0.7 }), /stand-\w+ reaches .* over the edge of a face of foot-/);
    assertArchetypeRefused(create({ brace: 0.12 }), /end of brace-\S+ reaches .* out of stand-/);
  });
});
