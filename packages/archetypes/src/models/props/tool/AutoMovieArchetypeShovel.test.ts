import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeClayWorkpiece } from "../household/AutoMovieArchetypeClayWorkpiece";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";

describe("AutoMovieArchetypeShovel", (): void => {
  test("hollows the blade toward +Z, treads over it and opens the yoke for the fingers", (): void => {
    const declaration = AutoMovieArchetypeShovel.create(OWN_LONG_TOOL_INPUTS.shovel);
    const { model, reader } = prepareStationery(declaration);
    const { length, width, crossbar, shaftDiameter, bladeHeight, gripHeight, sheet, dish, step, mass } =
      OWN_LONG_TOOL_INPUTS.shovel;
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
    const blade = archetypeExtent(reader, "z", ["head"]);
    same(blade.low, 0, "the blade's back");
    assert.ok(blade.high >= dish && blade.high <= dish + sheet, "its sides stand before its middle");
    const crossed = crossedFaces(declaration);
    // Down the whole blade beside its middle: within the sheet, before it and behind it.
    const down = (z: number): number =>
      crossed(
        ["head"],
        { x: 0.01 * width, y: 1.1 * bladeHeight, z },
        { x: 0.01 * width, y: -0.1 * bladeHeight, z },
      );
    assert.equal(down(0.4 * sheet), 2, "one sheet from its top to its edge");
    assert.equal(down(2 * sheet), 0, "a hollow before the sheet");
    assert.equal(down(-0.4 * sheet), 0, "nothing behind the sheet");
    same(archetypeExtent(reader, "z", ["tread"]).low, -step, "the tread behind the blade");
    const support = stationerySite(model, "supportGrip");
    same(support.aperture!, shaftDiameter, "a hand round the shaft");
    same(archetypeExtent(reader, "y", ["shaft"]).low, bladeHeight, "the shaft from the blade's top");
    // Between the yoke's arms under the bar, then through one arm beside its
    // middle, where the two prisms it is built of meet.
    const through = (x: number): number => {
      const at = { x, y: length - shaftDiameter - 0.35 * (gripHeight - shaftDiameter) };
      return crossed(["head", "shaft", "grip", "yoke"], { ...at, z: 0.1 }, { ...at, z: -0.1 });
    };
    assert.equal(through(0.01 * crossbar), 0, "fingers pass under the bar");
    assert.equal(through(0.5 * crossbar - 0.1 * shaftDiameter), 2, "an arm");
    same(Object.values(model.masses).reduce((sum, part) => sum + part, 0), mass, "mass");
  });
});

test("Preserve tool dimensions and material volume during release and extension", () => {
  const { height, floorThickness, bellyDiameter } = AutoMovieArchetypeClayWorkpiece.REFERENCE.cylinder;
  readObjects({
    shovel: AutoMovieArchetypeShovel.part({
      length: 1.2, forkHeight: 0.018, armDepth: 0.016, armThickness: 0.012, barDiameter: 0.024,
    }),
    clay: AutoMovieArchetypeClayWorkpiece.part({ kind: "cylinder", later: [{ stretchTo: 2 * height }] }),
  }, ({ site }) => {
    assert.ok(Math.abs(site("shovel", "grip").at[1] - 1.188) < 1e-9);
    for (const worked of [0, 0.5, 1]) {
      const radius = site("clay", "leftOuterWall", { worked }).at[0];
      const top = site("clay", "rimTop", { worked }).at[1];
      const floor = site("clay", "inside", { worked }).at[1];
      assert.ok(Math.abs(top - height * (1 + worked)) < 1e-9);
      assert.ok(Math.abs(floor - floorThickness * (1 + worked)) < 1e-9);
      assert.ok(Math.abs((2 * radius / bellyDiameter) ** 2 * top / height - 1) < 1e-9);
    }
  });
});
