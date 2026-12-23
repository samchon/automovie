import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBalancePole } from "./AutoMovieArchetypeBalancePole";

const location = { file: "src/models/gym/AutoMovieArchetypeBalancePole.test.ts", line: 11, column: 18 };
const gym = GYM_INPUTS.balancePole;
/** An author's own long, thin pole for the high wire, whose ends hang. */
const high = { length: 9, grip: 0.9, hand: 0.1, diameter: 0.045, mass: 15, drop: 0.7 } as const;

describe("AutoMovieArchetypeBalancePole", (): void => {
  test("lies along X with a hand at each side of its middle, at every size", (): void => {
    for (const params of [gym, high]) {
      const { model, affordance, site } = prepareArchetype(AutoMovieArchetypeBalancePole.create({ location, ...params }));
      for (const [id, side] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
        assertNear(site(id).x, side * params.grip / 2, id);
        assertNear(site(id).y, 0, `${id} on the pole's axis`);
        assertNear(affordance(id).aperture!, params.diameter, `${id} round the pole`);
        assertNear(affordance(id).length!, params.hand, `${id} along the pole`);
      }
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("stays straight without a drop, and hangs at both ends by a measured one", (): void => {
    const straight = prepareArchetype(AutoMovieArchetypeBalancePole.create({ location, ...gym })).reader;
    assertNear(archetypeExtent(straight, "x").size, gym.length, "end to end");
    assertNear(archetypeExtent(straight, "y").size, gym.diameter, "level");
    const { reader, model } = prepareArchetype(AutoMovieArchetypeBalancePole.create({ location, ...high }));
    const rise = archetypeExtent(reader, "y");
    const run = archetypeExtent(reader, "x");
    // The slanted end faces reach less than one radius beyond the axis.
    const radius = high.diameter / 2;
    assertNear(rise.high, radius, "level between the hands");
    assert.ok(rise.low <= -high.drop && rise.low >= -high.drop - radius, `${rise.low}`);
    assertNear(run.high, -run.low, "even to both sides");
    assert.ok(run.high >= high.length / 2 && run.high <= high.length / 2 + radius, `${run.high}`);
    // The hanging ends bring the weight below the hands.
    assert.ok(model.properties!.centerOfMass.y < 0 && model.properties!.centerOfMass.y > -high.drop);
  });

  test("refuses hands that overlap or reach past the end", (): void => {
    const refuse = (params: Partial<AutoMovieArchetypeBalancePole.IParams>, reason: RegExp) =>
      assertArchetypeRefused(AutoMovieArchetypeBalancePole.create({ location, ...high, ...params }), reason);
    refuse({ length: 0.95 }, /leftGrip reaches .* out of pole/);
    refuse({ grip: 0.08 }, /Measured hand/);
  });
});
