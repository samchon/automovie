import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { partMass } from "../../../internal/test/archetypes/partMass";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";

afterAll(() => archetypeFamilyCompiler.close());

const HICKORY = 800;

function axe(seed: number, pollInset = 0, headMass?: number) {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeForestAxe.create({ pollInset, headMass }, seed),
  ));
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const { properties, affordances } = publication.model;
  assert.ok(properties);
  return { publication, reader, body: properties, affordances };
}

describe("AutoMovieArchetypeForestAxe", (): void => {
  test("sizes the handle by its hickory's mass, sets the poll flush with its back and the edge a head's length ahead facing +Z", (): void => {
    const tool = axe(0);
    // Gränsfors Bruk 430 weighs 1.2 kg on a head 163 mm long.
    const headLength = 0.163;
    const face = tool.affordances.find(({ id }) => id === "edge")!;
    const edge: number = face.width!;
    const length: number = archetypeExtent(tool.reader, "y").size;
    assert.ok(Math.abs(tool.body.mass - 1.2) <= 1e-9, "the axe's mass");
    assert.ok(Math.abs(archetypeExtent(tool.reader, "z").size - headLength) <= 1e-9, "the head's length");
    // Hickory over the handle above the head weighs the whole less the head.
    const wood: number = 1.2 - partMass(tool.publication, "head");
    const diameter: number = Math.sqrt((4 * wood) / (Math.PI * HICKORY * (length - edge)));
    const shaft = tool.affordances.find(({ id }) => id === "grip")!;
    assert.ok(Math.abs(shaft.aperture! - diameter) <= 1e-9, "handle diameter");
    assert.ok(Math.abs(shaft.length! - (length - edge)) <= 1e-12, "the bare handle above the head");
    assert.ok(Math.abs(archetypeExtent(tool.reader, "z").low + diameter / 2) <= 1e-9, "poll flush with the handle's back");
    assert.ok(Math.abs(face.frame.translation.z - (headLength - diameter / 2)) <= 1e-9, "edge ahead of the handle");
    assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-9, "face along +Z");
  });

  test("takes a fixed head weight as given", (): void => {
    const tool = axe(5, 0.02, 0.9);
    const shaft = archetypeExtent(tool.reader, "z", ["shaft"]);
    const head = archetypeExtent(tool.reader, "z", ["head"]);
    assert.ok(Math.abs(shaft.low - head.low - 0.02) <= 1e-9);
    assert.ok(Math.abs(partMass(tool.publication, "head") - 0.9) <= 1e-12);
  });

  test("grinds the head from its cheeks to a thin edge and sizes the handle by the author's wood", (): void => {
    const params = OWN_LONG_TOOL_INPUTS.forestAxe;
    const declaration = AutoMovieArchetypeForestAxe.create(params);
    const { publication, reader } = prepareStationery(declaration);
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
    const head = archetypeExtent(reader, "z", ["head"]);
    same(head.size, params.headLength, "the head's length");
    same(archetypeExtent(reader, "x", ["head"]).size, params.headThickness, "its poll");
    same(archetypeExtent(reader, "y", ["head"]).size, params.edge, "its edge");
    same(archetypeExtent(reader, "y").high, params.length, "the axe's length");
    const crossed = crossedFaces(declaration);
    /** Across the head at half its height, a share of its length from the poll. */
    const beside = (share: number): number => {
      const at = { x: 0.4 * params.headThickness, z: head.low + share * params.headLength };
      return crossed(["head"], { ...at, y: -0.01 }, { ...at, y: params.edge + 0.01 });
    };
    assert.equal(beside(0.2), 2, "the cheek is as thick as the poll");
    assert.equal(beside(0.95), 0, "the bit is ground away");
    same(
      partMass(publication, "shaft"),
      params.mass - params.headMass,
      "the bowed handle's mass",
    );
    const straight = prepareStationery(
      AutoMovieArchetypeForestAxe.create({ ...params, bow: 0 }),
    );
    same(
      archetypeExtent(straight.reader, "x", ["shaft"]).size,
      Math.sqrt(
        (4 * (params.mass - params.headMass)) /
          (Math.PI * params.handleDensity * (params.length - params.edge)),
      ),
      "the handle's thickness",
    );
  });

  test("reports a bit thicker than the poll", (): void => {
    assertArchetypeFault(
      AutoMovieArchetypeForestAxe.create({ ...OWN_LONG_TOOL_INPUTS.forestAxe, bitThickness: 0.04 }),
      "The bit is ground thinner than the poll.",
    );
  });
});
