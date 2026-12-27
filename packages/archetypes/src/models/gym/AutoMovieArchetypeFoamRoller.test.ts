import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { publishedParts } from "../../executable/cases/internal/publishedParts";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFoamRoller } from "./AutoMovieArchetypeFoamRoller";

const { solid, bored } = GYM_INPUTS.foamRoller;

describe("AutoMovieArchetypeFoamRoller", (): void => {
  test("lays a solid and a bored roller of their own sizes on the floor", (): void => {
    for (const params of [solid, bored]) {
      const { model, reader, site } = prepareArchetype(AutoMovieArchetypeFoamRoller.create({ ...params }));
      assertNear(archetypeExtent(reader, "x").size, params.length, "length");
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(site("top").y, params.diameter, "top");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("gives each hand one half of the roller", (): void => {
    const { affordance, site } = prepareArchetype(AutoMovieArchetypeFoamRoller.create({ ...solid }));
    assertNear(site("leftGrip").x, solid.length / 4, "left");
    assertNear(site("rightGrip").x, -solid.length / 4, "right");
    assertNear(affordance("leftGrip").aperture!, solid.diameter, "aperture");
  });

  test("reports a bore as wide as the roller", (): void => {
    assertArchetypeFault(AutoMovieArchetypeFoamRoller.create({
      ...bored, bore: bored.diameter,
    }), "The bore runs through the roller.");
  });

  test("publishes the stated squeeze of the roller and is rigid without one", (): void => {
    const squeeze = {
      type: "squeeze",
      area: 0.02,
      readings: [
        { load: 50, depth: 0.005 },
        { load: 200, depth: 0.015 },
      ],
      greatest: 0.025,
      source: "Authored for this test.",
    } as const;
    for (const params of [solid, bored])
      for (const stated of [squeeze, undefined]) {
        const publication = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeFoamRoller.create({ ...params, squeeze: stated }),
          ),
        );
        assert.deepEqual(
          requireArchetypeFixture(compiler.model.product(publication, { type: "yields" })),
          stated === undefined
            ? {}
            : Object.fromEntries(
                publishedParts({ compiler, publication }, "roller").map((id) => [id, stated]),
              ),
        );
      }
  });
});
