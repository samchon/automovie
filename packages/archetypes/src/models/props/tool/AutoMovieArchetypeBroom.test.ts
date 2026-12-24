import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeBroom", (): void => {
  test("stands the bristles on the ground, sweeping with its underside, and the shaft up to the drawn length", (): void => {
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeBroom.create(LONG_TOOL_INPUTS.broom, seed)),
      );
      const broom = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent", "direction"], sites: publication.model.affordances.map(({ id }) => id),
      }));
      const { length, mass } = broom.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      assert.ok(Math.abs(archetypeExtent(reader, "y", ["bristles"]).low) <= 1e-12, `${seed} bristles on the ground`);
      assert.ok(Math.abs(archetypeExtent(reader, "y").high - length) <= 1e-12, `${seed} length`);
      assert.ok(Math.abs(broom.properties!.mass - mass) <= 1e-12, `${seed} mass`);
      const face = broom.affordances.find((site) => site.id === "face")!;
      near(face.frame.translation, { x: 0, y: 0, z: 0 }, `${seed} the face at the origin`);
      near(
        requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site: face.id, axis: "y" } })).unit,
        { x: 0, y: -1, z: 0 },
        `${seed} facing down`,
      );
    }
  });

  test("takes the two hands on the shaft's axis above the bristles, the upper above the lower, round the shaft", (): void => {
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeBroom.create(LONG_TOOL_INPUTS.broom, seed)),
      );
      const broom = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent", "direction"], sites: publication.model.affordances.map(({ id }) => id),
      }));
      const diameter: number | undefined = broom.dimensions.shaftDiameter;
      assert.ok(diameter !== undefined, `${seed}`);
      const head: number = archetypeExtent(reader, "y", ["head"]).high;
      const shaft = broom.affordances.find((site) => site.id === "shaft")!;
      assert.equal(shaft.grip, "two-hand");
      assert.equal(shaft.symmetry, "round");
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - diameter) <= 1e-12, `${seed} shaft aperture`);
      for (const id of ["lowerGrip", "upperGrip"] as const) {
        const grip = broom.affordances.find((site) => site.id === id)!;
        assert.equal(grip.grip, "power", id);
        assert.equal(grip.symmetry, "round", id);
        assert.ok(grip.aperture !== undefined && Math.abs(grip.aperture - diameter) <= 1e-12, `${seed} ${id} aperture`);
        near(
          grip.frame.translation,
          { x: 0, y: LONG_TOOL_INPUTS.broom[`${id}Height`], z: 0 },
          `${seed} ${id} on the axis at its authored height`,
        );
        assert.ok(grip.frame.translation.y > head, `${seed} ${id} above the bristles`);
        near(
          requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site: grip.id, axis: "y" } })).unit,
          { x: 0, y: 0, z: -1 },
          `${seed} ${id} toward -Z`,
        );
      }
    }
  });

  test("reports hands that leave the clear shaft or change places", (): void => {
    for (const [name, dimension, height] of [
      ["upper above the shaft", "upperGripHeight", 1.56],
      ["lower on the head", "lowerGripHeight", 0.08],
      ["upper at the lower", "upperGripHeight", 0.86],
    ] as const) {
      const result = compiler.model.compile(
        AutoMovieArchetypeBroom.create({ ...LONG_TOOL_INPUTS.broom, [dimension]: height }, 1),
      );
      const faults = requireDrawnFaults(result, name);
      assert.ok(faults.some(({ segments }) => segments.includes(dimension)), name);
    }
  });

  test("stands the block on bristles of their own height, tufts from the floor to it over the whole head", (): void => {
    for (const params of [LONG_TOOL_INPUTS.broom, OWN_LONG_TOOL_INPUTS.broom]) {
      const { model, reader } = prepareStationery(AutoMovieArchetypeBroom.create(params));
      const { width, headHeight, headDepth, bristle, shaftDiameter } = model.dimensions;
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
      same(archetypeExtent(reader, "y", ["bristles"]).high, bristle!, "the bristles' height");
      same(archetypeExtent(reader, "y", ["head"]).low, bristle!, "the block on them");
      same(archetypeExtent(reader, "y", ["head"]).high, headHeight!, "the head's height");
      same(archetypeExtent(reader, "z", ["head"]).size, headDepth!, "the head's depth");
      for (const row of ["tuftA", "tuftB", "tuftC", "tuftD"]) {
        const tuft = requireArchetypeFixture(
          reader.read({
            type: "extent",
            state: {},
            parts: [`${row}-0`],
            along: { x: 0, y: 1, z: 0 },
          }),
        );
        same(tuft.min, 0, `${row} on the floor`);
        same(tuft.max, bristle!, `${row} up to the block`);
      }
      assert.ok(model.masses.bristles! < model.masses.head!, "the bristles are lighter than the wood");
      same(stationerySite(model, "upperGrip").frame.translation.y, params.upperGripHeight, "upper hand");
      same(stationerySite(model, "lowerGrip").frame.translation.y, params.lowerGripHeight, "lower hand");
      same(stationerySite(model, "shaft").aperture!, shaftDiameter!, "round the shaft");
      same(stationerySite(model, "face").width!, width!, "the whole head sweeps");
    }
  });

  test("publishes the stated squeeze of the bristles and keeps them stiff without one", (): void => {
    // Authored loads and depths: no broom was measured.
    const squeeze = {
      type: "squeeze",
      area: 0.01,
      readings: [{ load: 30, depth: 0.004 }, { load: 90, depth: 0.012 }],
      greatest: 0.03,
      source: "Authored for this test.",
    } as const;
    for (const stated of [squeeze, undefined]) {
      const built = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeBroom.create({ ...OWN_LONG_TOOL_INPUTS.broom, squeeze: stated }),
        ),
      );
      assert.deepEqual(
        requireArchetypeFixture(compiler.model.product(built, { type: "yields" })),
        stated === undefined
          ? {}
          : Object.fromEntries(
              publishedParts({ compiler, publication: built }, "bristles").map((id) => [id, stated]),
            ),
      );
    }
  });

  test("reports bristles without a block over them", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeBroom.create({ ...OWN_LONG_TOOL_INPUTS.broom, bristle: 0.11 }),
      "Value outside The bristles stand in a block.",
    );
  });
});
