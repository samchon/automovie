import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeRhythmicBall } from "./AutoMovieArchetypeRhythmicBall";

const location = { file: "src/models/gym/AutoMovieArchetypeRhythmicBall.test.ts", line: 11, column: 18 };

describe("AutoMovieArchetypeRhythmicBall", (): void => {
  test("rests a ball of the norm's size or of an author's own on the floor", (): void => {
    // 160 mm is a training ball, smaller than the norm allows.
    for (const diameter of [0.18, 0.2, 0.16]) {
      const { reader, site, affordance } = prepareArchetype(AutoMovieArchetypeRhythmicBall.create({
        location, mass: 0.4, diameter,
      }));
      for (const axis of ["x", "y", "z"] as const) assertNear(archetypeExtent(reader, axis).size, diameter, axis);
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(affordance("grip").aperture!, diameter, "grip");
      assertNear(site("grip").y, diameter / 2, "centre");
      assertNear(site("palm").y, 0, "palm");
    }
    const { minimum, maximum } = AutoMovieArchetypeRhythmicBall.BANDS.diameter;
    const drawn = prepareArchetype(AutoMovieArchetypeRhythmicBall.create({ location, mass: 0.4 }, 6)).model.dimensions.diameter!;
    assert.ok(drawn >= minimum && drawn <= maximum);
  });

  test("carries its weight in its skin and rolls as a thin shell does", (): void => {
    const mass = 0.41;
    const diameter = 0.19;
    const { inertia } = prepareArchetype(AutoMovieArchetypeRhythmicBall.create({ location, mass, diameter })).model.properties!;
    // A thin shell turns with 2/3 m r^2, a ball full of rubber with 2/5.
    const shell = (2 / 3) * mass * (diameter / 2) ** 2;
    for (const one of [inertia.xx, inertia.yy, inertia.zz])
      assert.ok(Math.abs(one / shell - 1) <= 0.02, `${one} against ${shell}`);
  });

  test("sinks and bounces as it was measured", (): void => {
    const squeeze = {
      type: "squeeze", area: 0.002, readings: [{ load: 60, depth: 0.012 }], greatest: 0.06,
      source: "authored reading for this test",
    } as const;
    const measured = AutoMovieArchetypeRhythmicBall.create({
      location, mass: 0.41, diameter: 0.19, squeeze, rebound: { drop: 1, rise: 0.64 },
    });
    assert.deepEqual(measured.parts[0]!.yields, squeeze);
    assert.ok(Math.abs(prepareArchetype(measured).model.restitution! - 0.8) <= 1e-12);
  });

  test("refuses a ball lighter than the rule and one without a size", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeRhythmicBall.create({ location, mass: 0.399, diameter: 0.19 }), /400 g/);
    assertArchetypeRefused(AutoMovieArchetypeRhythmicBall.create({ location, mass: 0.41, diameter: 0 }), /./);
  });
});
