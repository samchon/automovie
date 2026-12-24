import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeExerciseBall } from "./AutoMovieArchetypeExerciseBall";

const location = { file: "src/models/gym/AutoMovieArchetypeExerciseBall.test.ts", line: 11, column: 18 };
const { stability, medicine } = GYM_INPUTS.exerciseBall;

describe("AutoMovieArchetypeExerciseBall", (): void => {
  test("rests a ball of its own diameter and weight on the floor", (): void => {
    for (const params of [stability, medicine]) {
      const { model, reader } = prepareArchetype(AutoMovieArchetypeExerciseBall.create({ location, ...params }));
      for (const axis of ["x", "y", "z"] as const)
        assertNear(archetypeExtent(reader, axis).size, params.diameter, axis);
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("takes a hand from any side, two hands from both, and a sitter on its crown", (): void => {
    const { affordance, site } = prepareArchetype(AutoMovieArchetypeExerciseBall.create({ location, ...medicine }));
    for (const id of ["grip", "leftGrip", "rightGrip"] as const) {
      assertNear(affordance(id).aperture!, medicine.diameter, id);
      assertNear(site(id).y, medicine.diameter / 2, id);
    }
    assertNear(site("top").y, medicine.diameter, "crown");
    assertNear(site("seat").y, medicine.diameter, "seat");
    assertNear(site("seat").z, affordance("seat").depth! / 2, "the seat lies about the crown");
  });

  test("keeps the mass of an inflated ball in its skin", (): void => {
    const inertia = (fill: "air" | "solid") => prepareArchetype(AutoMovieArchetypeExerciseBall.create({
      location, ...stability, fill,
    })).model.properties!.inertia;
    // A thin shell turns with 2/3 m r^2 and a solid ball with 2/5.
    assert.ok(JSON.stringify(inertia("air")) !== JSON.stringify(inertia("solid")));
  });

  test("sinks and bounces only as it was measured", (): void => {
    const plain = prepareArchetype(AutoMovieArchetypeExerciseBall.create({ location, ...stability })).model;
    assert.equal(plain.restitution, null);
    const squeeze = {
      type: "squeeze", area: 0.0314, readings: [{ load: 700, depth: 0.12 }], greatest: 0.3,
      source: "authored reading for this test",
    } as const;
    const measured = AutoMovieArchetypeExerciseBall.create({
      location, ...stability, squeeze, rebound: { drop: 1, rise: 0.49 },
    });
    assert.deepEqual(measured.parts[0]!.yields, squeeze);
    assert.ok(Math.abs(prepareArchetype(measured).model.restitution! - 0.7) <= 1e-12);
  });

  test("refuses a ball that comes back above its drop and one without a size", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeExerciseBall.create({
      location, ...stability, rebound: { drop: 1, rise: 1.2 },
    }), /./);
    assertArchetypeRefused(AutoMovieArchetypeExerciseBall.create({ location, ...stability, diameter: 0 }), /./);
  });
});
