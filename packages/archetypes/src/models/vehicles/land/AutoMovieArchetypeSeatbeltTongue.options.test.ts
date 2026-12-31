import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSeatbeltTongue } from "./AutoMovieArchetypeSeatbeltTongue";

test("belt tongue sizes the steel blade and slot ribs independently of the moulded grip", () => {
  const sizes = {
    width: 0.07, thickness: 0.003, bladeWidth: 0.028, bladeLength: 0.032,
    windowWidth: 0.014, windowHeight: 0.012, windowRib: 0.008,
    gripHeight: 0.024, gripThickness: 0.016, slotWidth: 0.056, slotHeight: 0.008, slotRib: 0.005,
    mass: 0.071,
  };
  const fixture = openPartFixture({ tongue: AutoMovieArchetypeSeatbeltTongue.part(sizes) });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("tongue"));
    const plate = scene.parts.filter(({ id }) => id.includes("body-plate"));
    assert.ok(plate.length);
    const { min, max } = AutoMovieGeometryModel.restExtent(plate);
    assertTriple([min.x, min.y, min.z], [-0.035, -0.032, -0.0015], "blade and plate");
    assertTriple([max.x, max.y, max.z], [0.035, 0.042, 0.0015], "top rib");
    assertTriple(fixture.port("tongue", "tip").at, [0, 0, 0], "buckle datum");
    assertTriple(fixture.port("tongue", "mouth").at, [0, 0.033, 0], "slot centre");
    assertNear(fixture.weigh("tongue").mass, 0.071, "plate and grip");
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeSeatbeltTongue.part({ ...sizes, thickness: 0 }), /positive/);
});
