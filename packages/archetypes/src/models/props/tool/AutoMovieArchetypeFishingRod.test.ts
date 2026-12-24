import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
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

  test("holds the cork handle and bends the thinner blank over it, the handle standing still", (): void => {
    for (const params of [
      { ...LONG_TOOL_INPUTS.fishingRod, model: "NJX702MLFS" as const },
      OWN_LONG_TOOL_INPUTS.fishingRod,
    ]) {
      const { model, reader } = prepareStationery(
        AutoMovieArchetypeFishingRod.create(params, 1),
        true,
      );
      const { length, gripLength, shaftDiameter, blankDiameter } = model.dimensions;
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
      const handle = archetypeExtent(reader, "y", ["handle"]);
      same(handle.low, 0, "the butt");
      same(handle.high, gripLength!, "the handle's length");
      same(archetypeExtent(reader, "x", ["handle"]).size, shaftDiameter!, "the handle's thickness");
      const joints = model.affordances.filter(({ id }) => /^bend\d+$/.test(id));
      assert.ok(joints.length >= 3, "several links");
      same(archetypeExtent(reader, "y").high, length!, "straight at rest");
      const state = Object.fromEntries(joints.map(({ id, travel }) => [id, [travel!]]));
      const bent = archetypeExtent(reader, "y", undefined, state);
      assert.ok(bent.high < 0.99 * length!, "the tip comes down");
      assert.ok(
        archetypeExtent(reader, "z", undefined, state).size > 0.1 * length!,
        "the blank leaves its line",
      );
      same(archetypeExtent(reader, "x", undefined, state).size, shaftDiameter!, "in one plane");
      same(archetypeExtent(reader, "y", ["handle"], state).high, gripLength!, "the handle stands");
      assert.ok(blankDiameter! < shaftDiameter!, "the blank is thinner");
    }
  });

  test("reports a handle as long as the rod and a blank thicker than its handle", (): void => {
    for (const [change, reason] of [
      [{ gripLength: 3.1 }, "The blank stands out of its handle."],
      [{ blankDiameter: 0.03 }, "The handle holds the blank."],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeFishingRod.create({ ...OWN_LONG_TOOL_INPUTS.fishingRod, ...change }),
        reason,
      );
  });
});
