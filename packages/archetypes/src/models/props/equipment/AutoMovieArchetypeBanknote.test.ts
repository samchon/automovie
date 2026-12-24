import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBanknote } from "./AutoMovieArchetypeBanknote";

/**
 * "6.14 length × 2.61 width × 0.0043 in thickness = 156 × 66.3 × 0.11 mm" and
 * "Approx. 1 g" (English Wikipedia, United States one-dollar bill).
 */
describe("AutoMovieArchetypeBanknote", (): void => {
  test("lays a US note flat and centred: 156 mm along X, 66.3 mm along Z, 0.11 mm thick, 1 g", (): void => {
    const { reader, model: note } = prepareStationery(AutoMovieArchetypeBanknote.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeBanknote.test.ts", line: 14, column: 55 } }));
    for (const [axis, low, high] of [
      ["x", -0.078, 0.078],
      ["y", 0, 0.00011],
      ["z", -0.03315, 0.03315],
    ] satisfies ["x" | "y" | "z", number, number][]) {
      const extent = archetypeExtent(reader, axis);
      assert.ok(Math.abs(extent.low - low) <= 1e-12 && Math.abs(extent.high - high) <= 1e-12, axis);
    }
    assert.equal(note.properties?.mass, 0.001);
  });

  test("stacks one note's base on another's top face under its scene id", (): void => {
    const { reader, model: note } = prepareStationery(AutoMovieArchetypeBanknote.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeBanknote.test.ts", line: 27, column: 55 }, id: "note" }));
    assert.equal(note.id, "note");
    assert.ok(Math.abs(stationerySite(note, "top").frame.translation.y - archetypeExtent(reader, "y").high) <= 1e-12);
    assert.equal(stationerySite(note, "rest").frame.translation.y, 0);
  });
});
