import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { EXERCISE_MAT_SIZES } from "../../internal/training-apparatus/EXERCISE_MAT_SIZES";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeExerciseMat } from "./AutoMovieArchetypeExerciseMat";

/** An author's own thick landing mat, of no catalogue size. */
const landing = { length: 2, width: 1, thickness: 0.05, mass: 4.5 } as const;

describe("AutoMovieArchetypeExerciseMat", (): void => {
  test("lays out a mat measured whole, of no catalogue size", (): void => {
    const { model, reader, site, affordance } = prepareArchetype(
      AutoMovieArchetypeExerciseMat.create({ ...landing }),
    );
    assertNear(archetypeExtent(reader, "x").size, 1, "width");
    assertNear(archetypeExtent(reader, "z").size, 2, "length");
    assertNear(archetypeExtent(reader, "y").low, 0, "on the floor");
    assertNear(site("top").y, 0.05, "its top");
    assertNear(affordance("top").depth!, 2, "the whole length to lie on");
    assertNear(model.properties!.mass, 4.5, "mass");
  });

  test("keeps a catalogue mat's own measures but for the one the author states", (): void => {
    const { model } = prepareArchetype(
      AutoMovieArchetypeExerciseMat.create({ kind: "yoga", size: "71in", thickness: 0.004 }, 1),
    );
    assertNear(model.dimensions.thickness!, 0.004, "the author's thickness");
    assertNear(model.dimensions.length!, 71 * AutoMovieArchetypeUnits.INCH, "the catalogue's length");
    assertNear(model.properties!.mass, EXERCISE_MAT_SIZES.yoga["71in"].mass, "the catalogue's weight");
  });

  test("rests a rolled mat on the floor, to be gripped round its middle", (): void => {
    for (const [params, seed, rolled] of [
      [{ kind: "yoga", size: "71in" }, 1, { diameter: 0.13, core: 0.02 }],
      [landing, undefined, { diameter: 0.4 }],
    ] as const) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeExerciseMat.create({ ...params, rolled }, seed),
      );
      const width = model.dimensions.width!;
      const height = archetypeExtent(reader, "y");
      assertNear(height.low, 0, "on the floor");
      assertNear(height.size, rolled.diameter, "as thick as the roll");
      const across = archetypeExtent(reader, "x");
      assertNear(across.size, width, "as long as the mat is wide");
      assertNear(across.low, -across.high, "over the origin");
      assertNear(site("roll").y, rolled.diameter / 2, "held about its axis");
      assertNear(affordance("roll").aperture!, rolled.diameter, "the grasp round it");
      assert.ok(!model.affordances.some(({ id }) => id === "top"), "a roll is no place to lie");
    }
  });

  test("takes the author's colour laid out and rolled up", (): void => {
    for (const rolled of [undefined, { diameter: 0.4 }])
      assert.equal(
        AutoMovieArchetypeExerciseMat.create({ ...landing, rolled, color: "#a83c32" }).parts[0]!.color, "#a83c32",
      );
  });

  test("gives only as it was measured and reports a hole wider than its roll", (): void => {
    const squeeze = {
      type: "squeeze", area: 0.05, readings: [{ load: 700, depth: 0.01 }], greatest: 0.04,
      source: "authored reading for this test",
    } as const;
    for (const given of [undefined, squeeze])
      assert.deepEqual(
        AutoMovieArchetypeExerciseMat.create({ ...landing, squeeze: given }).parts[0]!.yields, given,
      );
    assertArchetypeFault(
      AutoMovieArchetypeExerciseMat.create({ ...landing, rolled: { diameter: 0.2, core: 0.3 } }),
      /The hole lies inside the roll/,
    );
  });
});
