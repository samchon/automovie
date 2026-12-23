import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeJumpRopeHandle } from "./AutoMovieArchetypeJumpRopeHandle";

const location = { file: "src/models/gym/AutoMovieArchetypeJumpRopeHandle.test.ts", line: 10, column: 18 };

describe("AutoMovieArchetypeJumpRopeHandle", (): void => {
  test("holds a hand along its length and the cord at its front tip, at every size", (): void => {
    const { HANDLES } = AutoMovieArchetypeJumpRope;
    for (const { params, length, grip } of [
      { params: { handle: "SR-1", mass: 0.06 }, length: HANDLES["SR-1"].handleLength!, grip: 0.022225 },
      { params: { handle: "SR-1S", mass: 0.05 }, length: HANDLES["SR-1S"].handleLength!, grip: 0.022225 },
      { params: { handle: "SR-1L", mass: 0.07 }, length: HANDLES["SR-1L"].handleLength!, grip: 0.022225 },
      { params: { handleLength: 0.21, gripDiameter: 0.03, mass: 0.12 }, length: 0.21, grip: 0.03 },
    ] as const) {
      const { model, reader, affordance, site } = prepareArchetype(
        AutoMovieArchetypeJumpRopeHandle.create({ location, ...params }),
      );
      assertNear(archetypeExtent(reader, "z").size, length, "length");
      assertNear(archetypeExtent(reader, "x").size, grip, "barrel");
      assertNear(affordance("grip").length!, length, "held along its length");
      assertNear(affordance("grip").aperture!, grip, "held round its barrel");
      assertNear(site("grip").z, 0, "held about its middle");
      assertNear(site("cordSocket").z, length / 2, "cord at the front tip");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("refuses a handle without a length", (): void => {
    assertArchetypeRefused(
      AutoMovieArchetypeJumpRopeHandle.create({ location, handleLength: 0, mass: 0.1 }), /A handle has a length/,
    );
  });
});
