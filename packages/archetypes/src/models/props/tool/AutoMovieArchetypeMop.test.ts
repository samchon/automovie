import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeMop", (): void => {
  test("stands the pad on the ground, wiping with its underside, and the shaft up to the drawn length", (): void => {
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeMop.create(LONG_TOOL_INPUTS.mop, seed)));
      const mop = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent", "direction"], sites: publication.model.affordances.map(({ id }) => id),
      }));
      const { length, mass } = mop.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      assert.ok(Math.abs(archetypeExtent(reader, "y", ["head"]).low) <= 1e-12, `${seed} pad on the ground`);
      assert.ok(Math.abs(archetypeExtent(reader, "y").high - length) <= 1e-12, `${seed} length`);
      assert.ok(Math.abs(mop.properties!.mass - mass) <= 1e-12, `${seed} mass`);
      const face = mop.affordances.find((site) => site.id === "face")!;
      near(face.frame.translation, { x: 0, y: 0, z: 0 }, `${seed} the face at the origin`);
      near(requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site: face.id, axis: "y" } })).unit, { x: 0, y: -1, z: 0 }, `${seed} facing down`);
    }
  });

  test("takes the two hands on the shaft's axis above the pad, the upper above the lower, round the shaft", (): void => {
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeMop.create(LONG_TOOL_INPUTS.mop, seed)));
      const mop = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent", "direction"], sites: publication.model.affordances.map(({ id }) => id),
      }));
      const diameter: number | undefined = mop.dimensions.shaftDiameter;
      assert.ok(diameter !== undefined, `${seed}`);
      const pad: number = archetypeExtent(reader, "y", ["head"]).high;
      const shaft = mop.affordances.find((site) => site.id === "shaft")!;
      assert.equal(shaft.grip, "two-hand");
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - diameter) <= 1e-12, `${seed} shaft aperture`);
      for (const id of ["lowerGrip", "upperGrip"] as const) {
        const grip = mop.affordances.find((site) => site.id === id)!;
        assert.equal(grip.grip, "power", id);
        assert.ok(grip.aperture !== undefined && Math.abs(grip.aperture - diameter) <= 1e-12, `${seed} ${id} aperture`);
        near(grip.frame.translation, { x: 0, y: LONG_TOOL_INPUTS.mop[`${id}Height`], z: 0 }, `${seed} ${id} on the axis at its authored height`);
        assert.ok(grip.frame.translation.y > pad, `${seed} ${id} above the pad`);
        near(requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site: grip.id, axis: "y" } })).unit, { x: 0, y: 0, z: -1 }, `${seed} ${id} toward -Z`);
      }
    }
  });

  test("turns the pad under a still shaft about its depth and its width, clear of the shaft to either end", (): void => {
    for (const params of [LONG_TOOL_INPUTS.mop, OWN_LONG_TOOL_INPUTS.mop]) {
      const { model, reader } = prepareStationery(AutoMovieArchetypeMop.create(params), true);
      const { width, headHeight, headDepth, swivel } = model.dimensions;
      const still = archetypeExtent(reader, "y", ["shaft"]);
      for (const [joint, across] of [["tilt", headDepth!], ["roll", width!]] as const) {
        const hinge = stationerySite(model, joint);
        assert.ok(Math.abs(hinge.travel! - swivel!) <= 1e-9, joint);
        assert.ok(Math.abs(hinge.reverse! - swivel!) <= 1e-9, joint);
        for (const degrees of [-swivel!, 30, swivel!]) {
          const state = { [joint]: [degrees] };
          const turned: number = (Math.abs(degrees) * Math.PI) / 180;
          assert.ok(
            Math.abs(
              archetypeExtent(reader, "y", ["head"], state).size -
                (across * Math.sin(turned) + headHeight! * Math.cos(turned)),
            ) <= 1e-9,
            `${joint} at ${degrees}`,
          );
          const shaft = archetypeExtent(reader, "y", ["shaft"], state);
          assert.ok(
            Math.abs(shaft.low - still.low) + Math.abs(shaft.high - still.high) <= 1e-9,
            `the shaft stands still under ${joint}`,
          );
          const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
          const down = AutoMovieGeometryQuaternion.rotateVector(
            stationerySite(pose, "face").frame.rotation,
            { x: 0, y: 1, z: 0 },
          );
          assert.ok(Math.abs(down.y + Math.cos(turned)) <= 1e-9, `the face rides ${joint}`);
        }
      }
    }
  });

  test("reports a lower hand on the pad's joint", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeMop.create({ ...OWN_LONG_TOOL_INPUTS.mop, lowerGripHeight: 0.07 }),
      "The lower hand holds the shaft above the pad's joint.",
    );
  });
});
