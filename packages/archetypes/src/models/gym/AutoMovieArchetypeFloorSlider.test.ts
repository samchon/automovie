import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFloorSlider } from "./AutoMovieArchetypeFloorSlider";

const { mass: sliderMass, ...sliderRest } = GYM_INPUTS.floorSlider;
const slider = { ...sliderRest, massKg: sliderMass } as const;

describe("AutoMovieArchetypeFloorSlider", (): void => {
  test("lies on the floor on its plate with its pad on top and publishes underside friction", (): void => {
    const friction = { with: "carpet", friction: 0.14, sliding: 0.1 } as const;
    const part = AutoMovieArchetypeFloorSlider.part({ ...slider, friction: [friction] });
    const fixture = openPartFixture({ slider: part });
    try {
      const ext = fixture.extent("slider");
      assertNear(ext.min.y, 0, "floor");
      assertNear(ext.max.y, slider.thickness, "thickness");
      assertNear(ext.max.x - ext.min.x, slider.diameter, "diameter");
      assertNear(fixture.port("slider", "tread").at[1], slider.thickness, "tread");
      assertNear(fixture.weigh("slider").mass, slider.massKg, "mass");
      assert.deepEqual(part.rig?.materials?.[0]?.pairs, [friction]);
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ slider: part });
  });
});
