import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeFloorSlider } from "./AutoMovieArchetypeFloorSlider";

const location = { file: "src/models/gym/AutoMovieArchetypeFloorSlider.test.ts", line: 10, column: 18 };
const slider = GYM_INPUTS.floorSlider;

describe("AutoMovieArchetypeFloorSlider", (): void => {
  test("lies on the floor on its plate, with the pad on top", (): void => {
    const { model, reader, affordance, site } = prepareArchetype(AutoMovieArchetypeFloorSlider.create({ location, ...slider }));
    const plate = archetypeExtent(reader, "y", ["base"]);
    assertNear(plate.low, 0, "floor");
    assertNear(plate.size, slider.base, "plate");
    assertNear(archetypeExtent(reader, "y", ["pad"]).low, slider.base, "pad on the plate");
    assertNear(site("tread").y, slider.thickness, "tread");
    assertNear(affordance("tread").width!, slider.diameter, "width");
    assertNear(model.properties!.mass, slider.mass, "mass");
  });

  test("refuses a plate as thick as the whole slider", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeFloorSlider.create({ location, ...slider, base: slider.thickness }), /./);
  });
});
