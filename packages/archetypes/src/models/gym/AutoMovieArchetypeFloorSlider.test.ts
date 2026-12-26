import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFloorSlider } from "./AutoMovieArchetypeFloorSlider";

const slider = GYM_INPUTS.floorSlider;

describe("AutoMovieArchetypeFloorSlider", (): void => {
  test("lies on the floor on its plate, with the pad on top", (): void => {
    const { model, reader, affordance, site } = prepareArchetype(AutoMovieArchetypeFloorSlider.create({ ...slider }));
    const plate = archetypeExtent(reader, "y", ["base"]);
    assertNear(plate.low, 0, "floor");
    assertNear(plate.size, slider.base, "plate");
    assertNear(archetypeExtent(reader, "y", ["pad"]).low, slider.base, "pad on the plate");
    assertNear(site("tread").y, slider.thickness, "tread");
    assertNear(affordance("tread").width!, slider.diameter, "width");
    assertNear(model.properties!.mass, slider.mass, "mass");
  });

  test("reports a plate as thick as the whole slider", (): void => {
    assertArchetypeFault(AutoMovieArchetypeFloorSlider.create({ ...slider, base: slider.thickness }), "The plate slides under its pad.");
  });

  test("publishes the stated underside friction", (): void => {
    const friction = {
      against: "carpet",
      static: 0.14,
      kinetic: 0.1,
      source: "Authored for this test.",
    } as const;
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeFloorSlider.create({ ...slider, friction: [friction] }),
      ),
    );
    const read = requireArchetypeFixture(
      compiler.model.product(publication, {
        type: "friction",
        part: "base",
        against: "carpet",
      }),
    );
    assert.equal(read.static, friction.static);
    assert.equal(read.kinetic, friction.kinetic);
  });
});
