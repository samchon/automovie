import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeJumpRopeHandle } from "./AutoMovieArchetypeJumpRopeHandle";

describe("AutoMovieArchetypeJumpRopeHandle", (): void => {
  test("holds a hand along its length and the cord at its front tip", (): void => {
    // The maker states 6.75 in by 7/8 in.
    for (const { params, length, grip } of [
      { params: { handle: "SR-1", mass: 0.06 }, length: 0.17145, grip: 0.022225 },
      { params: { handle: "specimen", handleLength: 0.21, gripDiameter: 0.03, mass: 0.12 }, length: 0.21, grip: 0.03 },
    ] as const) {
      const { model, reader, affordance, site } = prepareArchetype(
        AutoMovieArchetypeJumpRopeHandle.create({ ...params }),
      );
      assertNear(archetypeExtent(reader, "z").size, length, "length");
      assertNear(archetypeExtent(reader, "x").size, grip, "barrel");
      assertNear(affordance("grip").length!, length, "held along its length");
      assertNear(affordance("grip").aperture!, grip, "held round its barrel");
      assertNear(site("grip").z, 0, "held about its middle");
      assertNear(site("cordMount").z, length / 2, "cord at the front tip");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("reports a handle without a length", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeJumpRopeHandle.create({ handle: "specimen", handleLength: 0, mass: 0.1 }), /A handle has a length/,
    );
  });
});
