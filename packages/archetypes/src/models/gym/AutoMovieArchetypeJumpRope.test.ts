import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";

const location = { file: "src/models/gym/AutoMovieArchetypeJumpRope.test.ts", line: 10, column: 18 };
const INCH = 0.0254;
/** The maker's cables, 10 and 11 ft, and handles, inches. */
const CABLES = { "10ft": 120, "11ft": 132 } as const;
const HANDLES = { "SR-1": 6.75, "SR-1S": 5.25, "SR-1L": 7.5 } as const;
/** An author's own child's rope: short, thick and beaded, on no maker's parts. */
const beaded = { stock: 2.1, handleLength: 0.12, gripDiameter: 0.028, cord: 0.009, mass: 0.2 } as const;

describe("AutoMovieArchetypeJumpRope", (): void => {
  test("lies straight on the floor at the size of every cable and handle and of an author's own", (): void => {
    const named = (["10ft", "11ft"] as const).flatMap((cable) => (["SR-1", "SR-1S", "SR-1L"] as const).map((handle) => ({
      params: { cable, handle, mass: 0.15 },
      stock: CABLES[cable] * INCH,
      handleLength: HANDLES[handle] * INCH,
      cord: (3 / 32) * INCH, grip: 0.022225, mass: 0.15,
    })));
    for (const { params, stock, handleLength, cord, grip, mass } of [
      ...named, { params: beaded, ...beaded, grip: beaded.gripDiameter },
    ]) {
      const { model, reader, affordance, site } = prepareArchetype(AutoMovieArchetypeJumpRope.create({ location, ...params }));
      assertNear(archetypeExtent(reader, "x").size, stock + 2 * handleLength, "end to end");
      assertNear(archetypeExtent(reader, "z", ["cord"]).size, cord, "cord");
      assertNear(archetypeExtent(reader, "y", ["leftHandle"]).low, 0, "floor");
      assertNear(affordance("leftGrip").length!, handleLength, "handle");
      assertNear(affordance("leftGrip").aperture!, grip, "grip");
      assertNear(site("leftGrip").x, (stock + handleLength) / 2, "left handle");
      assertNear(site("rightGrip").x, -(stock + handleLength) / 2, "right handle");
      assertNear(model.properties!.mass, mass, "mass");
      assert.ok(!model.affordances.some(({ id }) => id === "ropeTurn"));
    }
  });

  test("turns a loop of the author's own rope about the two handles", (): void => {
    const swing = { separation: 0.4, reach: 0.7 };
    const { model, reader, site } = prepareArchetype(AutoMovieArchetypeJumpRope.create({ location, ...beaded, swing }));
    assertNear(model.dimensions.length!, 2 * (swing.reach - swing.separation / 2) + Math.PI * swing.separation / 2, "loop");
    assertNear(site("cordTop").y, swing.reach + beaded.cord / 2, "the loop's top");
    assertNear(site("cordTop", { ropeTurn: [90] }).z, swing.reach + beaded.cord / 2, "a quarter turn forward");
    assertNear(site("leftGrip").x, (swing.separation + beaded.handleLength) / 2, "handle outward");
    assertNear(archetypeExtent(reader, "x", ["cordLeg1"]).high, swing.separation / 2 + beaded.cord / 2, "loop width");
  });

  test("refuses a loop longer than its cable and one narrower than its cord", (): void => {
    const create = (params: Partial<AutoMovieArchetypeJumpRope.IParams>) =>
      AutoMovieArchetypeJumpRope.create({ location, ...beaded, ...params });
    assertArchetypeRefused(create({ swing: { separation: 0.4, reach: 1.1 } }), /cut from the available cable/);
    assertArchetypeRefused(create({ swing: { separation: 0.008 } }), /clear its cable diameter/);
    assertArchetypeRefused(create({ stock: 0 }), /cable has a length/);
  });
});
