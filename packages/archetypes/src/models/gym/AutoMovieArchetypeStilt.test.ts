import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeStilt } from "./AutoMovieArchetypeStilt";

const location = { file: "src/models/gym/AutoMovieArchetypeStilt.test.ts", line: 11, column: 18 };
const gym = GYM_INPUTS.stilt;
/** An author's own low, broad stilt for a child, held by hand and not strapped. */
const low = { height: 0.25, width: 0.14, length: 0.22, poleDiameter: 0.08, platform: 0.04, mass: 1.1 } as const;

describe("AutoMovieArchetypeStilt", (): void => {
  test("stands on its tip and carries the foot at every height and size", (): void => {
    for (const params of [gym, low]) {
      const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypeStilt.create({ location, ...params }));
      assertNear(site("foot").y, params.height, "foot");
      assertNear(site("tip").y, 0, "tip");
      assertNear(archetypeExtent(reader, "x", ["platform"]).size, params.width, "platform across");
      assertNear(archetypeExtent(reader, "z", ["platform"]).size, params.length, "platform along");
      assertNear(archetypeExtent(reader, "y", ["pole"]).high, params.height - params.platform, "pole under the platform");
      assertNear(archetypeExtent(reader, "x", ["pole"]).size, params.poleDiameter, "pole");
      assertNear(affordance("tip").width!, params.poleDiameter, "tip across");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
    const { model } = prepareArchetype(AutoMovieArchetypeStilt.create({ location, ...low }));
    assert.deepEqual(model.affordances.map(({ id }) => id).sort(), ["foot", "tip"]);
  });

  test("holds the foot under a strap and the calf in a cuff that is open in front", (): void => {
    const { reader, site, affordance } = prepareArchetype(AutoMovieArchetypeStilt.create({ location, ...gym }));
    const { strap, brace } = gym;
    const over = archetypeExtent(reader, "y", ["strap"]);
    assertNear(over.low, gym.height, "strap from the platform");
    assertNear(over.size, strap.rise + strap.thickness, "over the instep");
    assertNear(archetypeExtent(reader, "x", ["strap"]).size, gym.width, "from edge to edge");
    assertNear(archetypeExtent(reader, "z", ["strap"]).size, strap.width, "strap along the foot");
    assertNear(site("calf").y, gym.height + brace.height, "calf");
    assertNear(affordance("calf").radius!, brace.cuff / 2, "room for the calf");
    assertNear(archetypeExtent(reader, "y", ["cuff"]).size, brace.cuffHeight, "cuff");
    const along = archetypeExtent(reader, "z", ["cuff"]);
    assert.ok(along.high < -along.low, "the cuff is open in front");
    assertNear(archetypeExtent(reader, "x", ["cuff"]).high, brace.cuff / 2 + brace.wall, "the outer side has a wall");
    const closer = prepareArchetype(AutoMovieArchetypeStilt.create({ location, ...gym, brace: { ...brace, opening: 40 } }));
    // The wall ends 20 degrees from the front, on its outer face.
    assertNear(
      archetypeExtent(closer.reader, "z", ["cuff"]).high,
      (brace.cuff / 2 + brace.wall) * Math.cos(Math.PI / 9), "a narrower gap",
    );
  });

  test("refuses a pole that shows beside its platform and a strap without room for a foot", (): void => {
    const refuse = (params: Partial<AutoMovieArchetypeStilt.IParams>, reason: RegExp) =>
      assertArchetypeRefused(AutoMovieArchetypeStilt.create({ location, ...gym, ...params }), reason);
    refuse({ length: 0.04 }, /pole reaches .* over the edge of a face of platform/);
    refuse({ strap: { ...gym.strap, thickness: 0.06 } }, /foot fits between/);
    refuse({ brace: { ...gym.brace, height: 0.02 } }, /cuff enters .* into platform/);
    refuse({ brace: { ...gym.brace, opening: 200 } }, /holds it on both sides/);
  });
});
