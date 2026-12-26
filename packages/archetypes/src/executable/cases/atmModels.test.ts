import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeAtm } from "../../models/architecture/structure/AutoMovieArchetypeAtm";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { MACHINE_INPUTS } from "./internal/MACHINE_INPUTS";

describe("an ATM", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeAtm.create({ mass: MACHINE_INPUTS.atm.mass }, 1),
    ),
  );
  const atm = publication.model;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );

  test("sets its upright screen back in the cabinet's front", (): void => {
    const screen = atm.affordances.find(({ id }) => id === "face")!;
    assert.ok(
      Math.abs(AutoMovieGeometryTransform.axis(screen.frame, "y").z - 1) <=
        1e-9,
      "screen faces +Z",
    );
    const front: number = archetypeExtent(reader, "z", ["cabinet-front"]).high;
    // NCR's 244 mm behind the front of a shelf that stands 174 mm out.
    assert.ok(Math.abs(front - screen.frame.translation.z - 0.07) <= 1e-9);
  });

  // NCR's 381 mm screen diagonal.
  test("splits the screen's 15 in diagonal", (): void => {
    const screen = atm.affordances.find(({ id }) => id === "face")!;
    const width: number = screen.width! * 1000;
    const depth: number = screen.depth! * 1000;
    assert.ok(Math.abs(width * width + depth * depth - 381 * 381) <= 0.5);
  });
});
