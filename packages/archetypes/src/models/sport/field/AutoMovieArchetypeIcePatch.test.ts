import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { partMass } from "../../../internal/test/archetypes/partMass";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeIcePatch } from "./AutoMovieArchetypeIcePatch";

test("places the entire contact patch above the mass of the ice", () => {
  for (const [width, length, thickness] of [[2.4, 4, 0.025], [1.5, 3, 0.04]] as const) {
    const { site, affordance, publication, reader } = prepareArchetype(
      AutoMovieArchetypeIcePatch.create({ width, length, thickness }, 1),
    );
    assertNear(site("top").y, 0, "level surface");
    assertNear(affordance("top").width!, width, "surface width");
    assertNear(affordance("top").depth!, length, "surface depth");
    assertNear(archetypeExtent(reader, "y").low, -thickness, "bottom of slab");
    assertNear(partMass(publication, "ice"), 916.8 * width * length * thickness, "freshwater ice");
  }
});
