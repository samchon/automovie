import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";


import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { partMass } from "../../../internal/test/archetypes/partMass";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";

afterAll(() => compiler.close());

const HICKORY = 800;

function axeDimensions(seed: number, pollInset = 0, headMass?: number) {
  return requireArchetypeFixture(compiler.model.product(
    AutoMovieArchetypeForestAxe.create({ pollInset, headMass }, seed),
    { type: "dimensions" },
  ));
}

function axe(seed: number, pollInset = 0, headMass?: number) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeForestAxe.create({ pollInset, headMass }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const { properties, dimensions, affordances } = publication.model;
  assert.ok(properties);
  return { publication, reader, body: properties, dimensions, affordances };
}
type Axe = ReturnType<typeof axe>;

function edgeOf(tool: Axe): number {
  const width: number | undefined = tool.affordances.find(({ id }) => id === "edge")!.width;
  assert.ok(width !== undefined, "the face states its edge");
  return width;
}

describe("AutoMovieArchetypeForestAxe", (): void => {
  test("keeps Gränsfors Bruk's Scandinavian Forest Axe inside its cited bands over 200 seeds", (): void => {
    const source: string = "Gränsfors Bruk 430, The Axe Book and Knives and Tools";
    assert.deepEqual(
      archetypeBandSweep.verify(
        [
          {
            name: "axe length",
            minimum: 25 * AutoMovieArchetypeUnits.INCH,
            maximum: 0.65,
            source,
            drawn: (d): number => d.length!,
            measure: (tool: Axe): number => archetypeExtent(tool.reader, "y").size,
          },
          {
            name: "head length",
            minimum: 0.163,
            maximum: 0.163,
            source,
            drawn: (d): number => d.headLength!,
            measure: (tool: Axe): number => archetypeExtent(tool.reader, "z").size,
          },
          {
            name: "edge",
            minimum: 3.5 * AutoMovieArchetypeUnits.INCH,
            maximum: 0.09,
            source,
            drawn: (d): number => d.edge!,
            measure: edgeOf,
          },
          {
            name: "head mass",
            minimum: 0.9,
            maximum: 2 * AutoMovieArchetypeUnits.POUND,
            source,
            drawn: (d): number => d.headMass!,
            // From the balance: the head's centre is half the edge up, the handle's halfway between the edge and the top.
            measure: (tool: Axe): number => {
              const edge: number = edgeOf(tool);
              const handle: number = (edge + archetypeExtent(tool.reader, "y").size) / 2;
              const centre: number | undefined = tool.body.centerOfMass?.y;
              assert.ok(centre !== undefined, "the axe states its centre of mass");
              return (tool.body.mass * (handle - centre)) / (handle - edge / 2);
            },
          },
          {
            name: "axe mass",
            minimum: 1.2,
            maximum: 1.2,
            source,
            drawn: (d): number => d.mass!,
            measure: (tool: Axe): number => tool.body.mass,
          },
        ],
        {
          draw: (seed: number) => axeDimensions(seed),
          produce: (seed: number): Axe => axe(seed),
        },
      ),
      [],
    );
  });

  test("sizes the handle by its hickory's mass, sets the poll flush with its back and the edge a head's length ahead facing +Z", (): void => {
    for (const seed of [0, 1, 2]) {
      const tool: Axe = axe(seed);
      const edge: number = edgeOf(tool);
      const length: number = archetypeExtent(tool.reader, "y").size;
      const headMass: number | undefined = tool.dimensions.headMass;
      const headLength: number | undefined = tool.dimensions.headLength;
      assert.ok(headMass !== undefined && headLength !== undefined, `${seed}`);
      // Hickory over the handle above the head weighs the whole less the head.
      const diameter: number = Math.sqrt((4 * (tool.body.mass - headMass)) / (Math.PI * HICKORY * (length - edge)));
      const shaft = tool.affordances.find(({ id }) => id === "grip")!;
      assert.ok(shaft.aperture !== undefined && Math.abs(shaft.aperture - diameter) <= 1e-9, `${seed} handle diameter`);
      assert.ok(shaft.length !== undefined && Math.abs(shaft.length - (length - edge)) <= 1e-12, `${seed} the bare handle above the head`);
      assert.ok(Math.abs(archetypeExtent(tool.reader, "z").low + diameter / 2) <= 1e-9, `${seed} poll flush with the handle's back`);
      const face = tool.affordances.find(({ id }) => id === "edge")!;
      assert.ok(Math.abs(face.frame.translation.z - (headLength - diameter / 2)) <= 1e-9, `${seed} edge ahead of the handle`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-9, `${seed} face along +Z`);
    }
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
