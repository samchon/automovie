import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeSled } from "./AutoMovieArchetypeSled";

const gym = GYM_INPUTS.sled;
const INCH = AutoMovieArchetypeUnits.INCH;
const POUND = AutoMovieArchetypeUnits.POUND;
/** The maker's two sleds. */
const SLICE = { length: 27.5 * INCH, width: 22.75 * INCH, height: 37.25 * INCH, mass: 65 * POUND } as const;
const ECHO_DOG = { length: 36.5 * INCH, width: 25 * INCH, height: 37.5 * INCH, mass: 87 * POUND } as const;
/** An author's own long, low sled on no maker's model. */
const own = {
  model: "specimen", spacing: 0.7, base: 0.06, hand: 0.15, pole: 0.05, poleMass: 3,
  length: 1.2, width: 0.85, height: 1.05, mass: 48,
} as const;

describe("AutoMovieArchetypeSled", (): void => {
  test("stands at the size of either named sled or at every size its author states", (): void => {
    for (const { params, size } of [
      { params: { ...gym, model: "Slice" }, size: SLICE },
      { params: { ...gym, model: "Echo Dog" }, size: ECHO_DOG },
      { params: own, size: own },
    ] as const) {
      const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypeSled.create({ ...params }));
      assertNear(archetypeExtent(reader, "z").low, 0, "back edge at the origin");
      assertNear(archetypeExtent(reader, "z").size, size.length, "length");
      assertNear(archetypeExtent(reader, "x").size, size.width, "width");
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(archetypeExtent(reader, "y").size, size.height, "height");
      assertNear(model.properties!.mass, size.mass, "mass");
      assertNear(site("top").y, params.base, "deck");
      assertNear(site("left").x, params.spacing / 2, "left pole");
      assertNear(site("right").x, -params.spacing / 2, "right pole");
      assertNear(affordance("left").aperture!, params.pole, "pole");
      assertNear(affordance("left").length!, params.hand, "grip");
    }
  });

  test("takes one size over the named sled's and reports poles that miss the base", (): void => {
    const create = (params: Partial<AutoMovieArchetypeSled.IParams>) =>
      AutoMovieArchetypeSled.create({ ...gym, model: "Slice", ...params });
    const { model, reader } = prepareArchetype(create({ height: 1.2 }));
    assertNear(archetypeExtent(reader, "y").size, 1.2, "stated height");
    assertNear(model.properties!.mass, SLICE.mass, "the named sled's mass");
    assertArchetypeFault(create({ spacing: 0.56 }), /leftPole reaches .* over the edge of a face of base/);
    assertArchetypeFault(create({ base: 0.8 }), /left enters .* into base/);
    assertArchetypeFault(create({ spacing: 0.02 }), /leftPole enters .* into rightPole/);
    assertArchetypeFault(create({ poleMass: 20 }), /part of the sled's weight/);
    assert.ok(model.masses.base! > 0);
  });
});
