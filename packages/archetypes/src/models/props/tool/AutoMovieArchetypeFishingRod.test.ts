import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";

/**
 * Each Daiwa Ninja X Spin rod's length and weight from Daiwa's specifications
 * (https://www.daiwa.com/scandinavia/product/n753a5g).
 */
const DAIWA = [
  ["NJX602MLFS", 1.83, 0.106],
  ["NJX702MLFS", 2.13, 0.131],
  ["NJX702MHFS", 2.13, 0.133],
  ["NJX802MLFS", 2.44, 0.141],
  ["NJX802MHFS", 2.44, 0.157],
  ["NJX802HFS", 2.44, 0.165],
  ["NJX902MLFS", 2.74, 0.178],
] satisfies [NonNullable<AutoMovieArchetypeFishingRod.IParams["model"]>, number, number][];

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeFishingRod", (): void => {
  test("stands each chosen Daiwa rod on its butt at its specified length and weight", (): void => {
    for (const [model, length, mass] of DAIWA) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeFishingRod.create({ ...LONG_TOOL_INPUTS.fishingRod, model }, 1)));
      const rod = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent"], sites: [],
      }));
      const drawn = archetypeExtent(reader, "y");
      assert.ok(Math.abs(drawn.low) <= 1e-12, `${model} butt on the origin`);
      assert.ok(Math.abs(drawn.high - length) <= 1e-12, `${model} length`);
      assert.ok(Math.abs(rod.properties!.mass - mass) <= 1e-12, `${model} weight`);
    }
  });

  test("grips the butt in a power grip round the shaft and casts from the tip along the rod", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeFishingRod.create(LONG_TOOL_INPUTS.fishingRod, 1)));
      const rod = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent"], sites: [],
      }));
    const length: number = archetypeExtent(reader, "y").high;
    const grip = rod.affordances.find((site) => site.id === "grip")!;
    assert.equal(grip.grip, "power");
    assert.ok(grip.length !== undefined, "the grip states its run");
    near(grip.frame.translation, { x: 0, y: grip.length / 2, z: 0 }, "the grip's middle above the butt");
    assert.ok(grip.aperture !== undefined && Math.abs(grip.aperture - archetypeExtent(reader, "x").size) <= 1e-12, "the shaft's diameter");
    const tip = rod.affordances.find((site) => site.id === "tip")!;
    near(tip.frame.translation, { x: 0, y: length, z: 0 }, "the tip at the rod's end");
    assert.equal(tip.direction, "along");
  });
});
