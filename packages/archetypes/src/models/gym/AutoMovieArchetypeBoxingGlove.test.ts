import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBoxingGlove } from "./AutoMovieArchetypeBoxingGlove";

const location = { file: "src/models/gym/AutoMovieArchetypeBoxingGlove.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.boxing;
/** An author's own large sparring glove for the right hand. */
const sparring = {
  length: 0.24, height: 0.19, width: 0.16, cuff: 0.12, cuffShare: 0.9,
  thumb: 0.05, thumbLength: 0.11, swell: 0.2, knuckles: 0.7, hand: "right", weight: "12oz",
} as const;

describe("AutoMovieArchetypeBoxingGlove", (): void => {
  test("shapes a fist, a cuff and a thumb on the hand's inner side at every size", (): void => {
    for (const [params, seed, inner] of [[gym, 1, -1], [sparring, undefined, 1]] as const) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeBoxingGlove.create({ location, ...params }, seed),
      );
      const size = model.dimensions as Record<string, number>;
      // The rules' figure draws the cuff three quarters as wide as the fist.
      const share = seed === undefined ? sparring.cuffShare : 0.75;
      assertNear(archetypeExtent(reader, "x", ["fist"]).size, params.width, "fist width");
      assertNear(archetypeExtent(reader, "y", ["fist"]).size, size.height!, "fist height");
      assertNear(archetypeExtent(reader, "z", ["fist"]).size, size.length!, "fist length");
      assertNear(archetypeExtent(reader, "y", ["fist"]).low, 0, "the fist on the floor");
      assertNear(archetypeExtent(reader, "x", ["cuff"]).size, share * params.width, "cuff width");
      assertNear(archetypeExtent(reader, "z", ["cuff"]).low, -size.cuff!, "cuff length");
      const thumb = archetypeExtent(reader, "x", ["thumb"]);
      assertNear((thumb.low + thumb.high) / 2, inner * params.width / 2, "the thumb's side");
      assertNear(archetypeExtent(reader, "z", ["thumb"]).size, size.thumbLength!, "thumb length");
      assertNear(site("face").z, size.length!, "the face at the knuckles");
      assertNear(affordance("face").width!, size.knuckles! * params.width, "the knuckles round off");
      assert.ok(size.knuckles! < 1, "to less than the fist");
      if (seed === undefined)
        for (const key of ["length", "height", "cuff", "cuffShare", "thumb", "thumbLength", "swell", "knuckles"] as const)
          assertNear(size[key]!, sparring[key], key);
    }
  });

  test("weighs what its author states in place of one of the rules' weights", (): void => {
    const { weight: _weight, ...unweighed } = sparring;
    const { model } = prepareArchetype(
      AutoMovieArchetypeBoxingGlove.create({ location, ...unweighed, mass: 0.41 }),
    );
    assertNear(model.properties!.mass, 0.41, "mass");
  });

  test("gives only as it was measured, in the fist and the thumb", (): void => {
    const squeeze = {
      type: "squeeze", area: 0.01, readings: [{ load: 500, depth: 0.02 }], greatest: 0.06,
      source: "authored reading for this test",
    } as const;
    for (const given of [undefined, squeeze]) {
      const { parts } = AutoMovieArchetypeBoxingGlove.create({ location, ...sparring, squeeze: given });
      for (const id of ["fist", "thumb", "cuff"])
        assert.deepEqual(parts.find((part) => part.id === id)!.yields, id === "cuff" ? undefined : given);
    }
  });

  test("reports a cuff or a thumb under the floor and a fist that never swells", (): void => {
    const create = (params: Partial<AutoMovieArchetypeBoxingGlove.IParams>) =>
      AutoMovieArchetypeBoxingGlove.create({ location, ...sparring, ...params });
    assertArchetypeFault(create({ cuffShare: 1.2 }), /The cuff lies above the floor/);
    assertArchetypeFault(create({ swell: 0.6 }), /swells before its middle/);
    assertArchetypeFault(create({ height: 0.04 }), /thumb reaches .* below/);
  });
});
