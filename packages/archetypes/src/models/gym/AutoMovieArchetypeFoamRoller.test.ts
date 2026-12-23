import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeFoamRoller } from "./AutoMovieArchetypeFoamRoller";

const location = { file: "src/models/gym/AutoMovieArchetypeFoamRoller.test.ts", line: 10, column: 18 };
const { solid, bored } = GYM_INPUTS.foamRoller;

describe("AutoMovieArchetypeFoamRoller", (): void => {
  test("lays a solid and a bored roller of their own sizes on the floor", (): void => {
    for (const params of [solid, bored]) {
      const { model, reader, site } = prepareArchetype(AutoMovieArchetypeFoamRoller.create({ location, ...params }));
      assertNear(archetypeExtent(reader, "x").size, params.length, "length");
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(site("top").y, params.diameter, "top");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("gives each hand one half of the roller", (): void => {
    const { affordance, site } = prepareArchetype(AutoMovieArchetypeFoamRoller.create({ location, ...solid }));
    assertNear(site("leftGrip").x, solid.length / 4, "left");
    assertNear(site("rightGrip").x, -solid.length / 4, "right");
    assertNear(affordance("leftGrip").aperture!, solid.diameter, "aperture");
  });

  test("refuses a bore as wide as the roller", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeFoamRoller.create({
      location, ...bored, bore: bored.diameter,
    }), /./);
  });
});
