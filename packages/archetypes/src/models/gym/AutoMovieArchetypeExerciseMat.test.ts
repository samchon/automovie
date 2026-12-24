import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeExerciseMat } from "./AutoMovieArchetypeExerciseMat";

const location = { file: "src/models/gym/AutoMovieArchetypeExerciseMat.test.ts", line: 11, column: 18 };
/** An author's own thick landing mat, of no catalogue size. */
const landing = { kind: "gym", length: 2, width: 1, thickness: 0.05, mass: 4.5 } as const;

describe("AutoMovieArchetypeExerciseMat", (): void => {
  test("lays out a mat measured whole, of no catalogue size", (): void => {
    const { model, reader, site, affordance } = prepareArchetype(
      AutoMovieArchetypeExerciseMat.create({ location, ...landing }),
    );
    assertNear(archetypeExtent(reader, "x").size, 1, "width");
    assertNear(archetypeExtent(reader, "z").size, 2, "length");
    assertNear(archetypeExtent(reader, "y").low, 0, "on the floor");
    assertNear(site("surface").y, 0.05, "its top");
    assertNear(affordance("surface").depth!, 2, "the whole length to lie on");
    assertNear(model.properties!.mass, 4.5, "mass");
  });

  test("keeps a catalogue mat's own measures but for the one the author states", (): void => {
    const { model } = prepareArchetype(
      AutoMovieArchetypeExerciseMat.create({ location, kind: "yoga", size: "71in", thickness: 0.004 }, 1),
    );
    assertNear(model.dimensions.thickness!, 0.004, "the author's thickness");
    assertNear(model.dimensions.length!, 71 * 0.0254, "the catalogue's length");
    assertNear(model.properties!.mass, 3.4, "the catalogue's weight");
  });

  test("rests a rolled mat on the floor, to be gripped round its middle", (): void => {
    for (const [params, seed, rolled] of [
      [{ kind: "yoga", size: "71in" }, 1, { diameter: 0.13, core: 0.02 }],
      [landing, undefined, { diameter: 0.4 }],
    ] as const) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeExerciseMat.create({ location, ...params, rolled }, seed),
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
      assert.ok(!model.affordances.some(({ id }) => id === "surface"), "a roll is no place to lie");
    }
  });

  test("takes the author's colour laid out and rolled up", (): void => {
    for (const rolled of [undefined, { diameter: 0.4 }])
      assert.equal(
        AutoMovieArchetypeExerciseMat.create({ location, ...landing, rolled, color: "#a83c32" }).parts[0]!.color, "#a83c32",
      );
  });

  test("gives only as it was measured and refuses a hole wider than its roll", (): void => {
    const squeeze = {
      type: "squeeze", area: 0.05, readings: [{ load: 700, depth: 0.01 }], greatest: 0.04,
      source: "authored reading for this test",
    } as const;
    for (const given of [undefined, squeeze])
      assert.deepEqual(
        AutoMovieArchetypeExerciseMat.create({ location, ...landing, squeeze: given }).parts[0]!.yields, given,
      );
    assertArchetypeRefused(
      AutoMovieArchetypeExerciseMat.create({ location, ...landing, rolled: { diameter: 0.2, core: 0.3 } }),
      /The hole lies inside the roll/,
    );
  });
});
