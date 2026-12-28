import assert from "node:assert/strict";
import { test } from "vitest";

import { BUILDING_INPUTS } from "../../../executable/cases/internal/BUILDING_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";

test("is as thick as the pole is stated", (): void => {
  const fixture = openPartFixture({
    pole: AutoMovieArchetypeHandhold.part({ ...BUILDING_INPUTS.pole, diameter: 0.035 }),
  });
  try {
    const { min, max } = fixture.extent("pole");
    assert.ok(Math.abs(max.x - min.x - 0.035) <= 1e-6);
  } finally {
    fixture.close();
  }
});

test("draws HAPPICH strap drops and masses and refuses invalid dimensions", (): void => {
  readPart(
    AutoMovieArchetypeHandhold.part({
      ...BUILDING_INPUTS.strap,
      strap: "673 mm, 135 g",
    }),
    (strap) => {
      const rail = strap.port("rail").at;
      const grip = strap.port("strap").at;
      assert.ok(Math.abs(rail[1] - grip[1] - 0.673) <= 1e-6);
      assert.ok(Math.abs(strap.weigh().mass - 0.135) <= 1e-6);
    },
  );

  refusePart(
    AutoMovieArchetypeHandhold.part({ kind: "pole", mass: 0 }),
    /positive|mass/i,
  );
  refusePart(
    AutoMovieArchetypeHandhold.part({ ...BUILDING_INPUTS.strap, run: 0 }),
    /positive|run/i,
  );
});
