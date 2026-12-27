import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";

const same = (actual: number, expected: number, label: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);

describe("AutoMovieArchetypeFishingRod", (): void => {
  test("stands a chosen Daiwa rod on its butt at its specified length and weight", (): void => {
    const { model, reader } = prepareStationery(
      AutoMovieArchetypeFishingRod.create({ ...LONG_TOOL_INPUTS.fishingRod, model: "NJX802HFS" }),
    );
    // Daiwa's Ninja X Spin, https://www.daiwa.com/scandinavia/product/n753a5g.
    const drawn = archetypeExtent(reader, "y");
    same(drawn.low, 0, "butt on the origin");
    same(drawn.high, 2.44, "length");
    same(model.properties!.mass, 0.165, "weight");
    same(stationerySite(model, "grip").aperture!, LONG_TOOL_INPUTS.fishingRod.shaftDiameter, "held round the handle");
  });

  test("bends the blank over the cork handle, the handle standing still", (): void => {
    const { length, gripLength, shaftDiameter } = OWN_LONG_TOOL_INPUTS.fishingRod;
    const { model, reader } = prepareStationery(
      AutoMovieArchetypeFishingRod.create(OWN_LONG_TOOL_INPUTS.fishingRod),
      true,
    );
    const joints = model.affordances.filter(({ id }) => /^bend\d+$/.test(id));
    assert.ok(joints.length >= 3, "several links");
    const state = Object.fromEntries(joints.map(({ id, travel }) => [id, [travel!]]));
    assert.ok(archetypeExtent(reader, "y", undefined, state).high < 0.99 * length, "the tip comes down");
    assert.ok(
      archetypeExtent(reader, "z", undefined, state).size > 0.1 * length,
      "the blank leaves its line",
    );
    same(archetypeExtent(reader, "x", undefined, state).size, shaftDiameter, "in one plane");
    const handle = archetypeExtent(reader, "y", ["handle"], state);
    same(handle.low, 0, "the butt");
    same(handle.high, gripLength, "the handle stands");
  });
});
