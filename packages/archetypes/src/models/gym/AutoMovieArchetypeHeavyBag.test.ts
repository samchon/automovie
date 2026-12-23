import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeHeavyBag } from "./AutoMovieArchetypeHeavyBag";

const location = { file: "src/models/gym/AutoMovieArchetypeHeavyBag.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.heavyBag;
/** An author's own long, thin bag on a chain of three strands. */
const banana = {
  height: 1.83, diameter: 0.3, mass: 52, chain: { length: 0.45, diameter: 0.012, mass: 2.4, strands: 3 },
} as const;

describe("AutoMovieArchetypeHeavyBag", (): void => {
  test("hangs a bag of any size under its hook and weighs it with its chain", (): void => {
    for (const [params, above] of [[gym, 0], [banana, banana.chain.length]] as const) {
      const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypeHeavyBag.create({ location, ...params }));
      const bag = archetypeExtent(reader, "y", ["bag"]);
      assertNear(bag.high, -above, "top");
      assertNear(bag.low, -above - params.height, "bottom");
      assertNear(archetypeExtent(reader, "x", ["bag"]).size, params.diameter, "across");
      assertNear(site("target").y, -above - params.height / 2, "struck at half its height");
      assertNear(site("target").z, params.diameter / 2, "struck on its face");
      assertNear(affordance("target").depth!, params.height, "the face is as tall as the bag");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("runs every strand of the chain from the hook to the bag's top", (): void => {
    const { model, reader } = prepareArchetype(AutoMovieArchetypeHeavyBag.create({ location, ...banana }));
    const strands = model.parts.filter(({ id }) => id.startsWith("chain-"));
    assert.equal(strands.length, 3);
    for (const { id } of strands) {
      const strand = archetypeExtent(reader, "y", [id]);
      assert.ok(Math.abs(strand.low + banana.chain.length) <= banana.chain.diameter, `${id} on the bag`);
      assert.ok(Math.abs(strand.high) <= banana.chain.diameter, `${id} at the hook`);
    }
  });

  test("swings away from the striker, sideways and round, about a hook that stays", (): void => {
    for (const params of [gym, banana]) {
      const { site } = prepareArchetype(AutoMovieArchetypeHeavyBag.create({ location, ...params }));
      const rest = site("target");
      assert.ok(site("target", { swing: [30] }).z < rest.z, "a blow drives the bag toward -Z");
      assert.ok(site("target", { sway: [30] }).x > rest.x, "a positive sway goes toward +X");
      const turned = site("target", { twist: [90] });
      assertNear(turned.x, params.diameter / 2, "a quarter turn faces the bag to +X");
      assertNear(turned.y, rest.y, "a turn keeps the height");
      for (const hinge of ["swing", "sway", "twist"]) {
        const { x, y, z } = site("hook", { [hinge]: [30] });
        assertNear(Math.hypot(x, y, z), 0, `hook under ${hinge}`);
      }
    }
  });

  test("gives only as it was measured and refuses a chain without a length", (): void => {
    const squeeze = {
      type: "squeeze", area: 0.02, readings: [{ load: 900, depth: 0.03 }], greatest: 0.1,
      source: "authored reading for this test",
    } as const;
    const bag = (params: Partial<AutoMovieArchetypeHeavyBag.IParams>) =>
      AutoMovieArchetypeHeavyBag.create({ location, ...gym, ...params });
    assert.equal(bag({}).parts[0]!.yields, undefined);
    assert.deepEqual(bag({ squeeze }).parts[0]!.yields, squeeze);
    assertArchetypeRefused(bag({ chain: { length: 0, diameter: 0.01, mass: 2 } }), /The hook stands above the bag/);
  });
});
